import { createRequire } from "node:module";
import path from "node:path";
import type { Request } from "express";

/** Runtime paths from repo root (PM2/npm start cwd), not from bundled dist/index.js. */
const projectRoot = process.cwd();
const serverRequire = createRequire(path.join(projectRoot, "package.json"));
const serverPublicDir = path.join(projectRoot, "server", "public");
const FB_APP_ID = "221910847987215";

const cmsStudio = serverRequire("./server/cmsStudioPages.cjs") as {
  cmsOgTitle: (serverPublicDir: string, slug: string) => string;
  cmsSlugIsPublished: (serverPublicDir: string, slug: string) => boolean;
  getPageMetaForSlug: (
    serverPublicDir: string,
    slug: string,
  ) => {
    title: string;
    lang: string;
    dir: string;
    description: string;
  } | null;
};
const cmsPages = serverRequire("./shared/cmsPages.cjs") as {
  resolveCmsPageId: (slug: string) => string | null;
};

export type SpaPageMeta = {
  title: string;
  description: string;
  htmlLang?: string;
  htmlDir?: string;
  ogUrl?: string;
  httpStatus?: number;
};

const DEFAULT_SPA_DESCRIPTION = "Click here to Enter the Chat Room";

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

/** Path for SPA meta; do not use req.path inside app.use("*") — it is "/" there. */
function requestPathname(req: Request): string {
  const raw = req.originalUrl || req.url || "/";
  const q = raw.indexOf("?");
  return (q >= 0 ? raw.slice(0, q) : raw) || "/";
}

function requestOrigin(req: Request): string {
  const host = req.headers.host ?? "localhost";
  const forwarded = req.headers["x-forwarded-proto"];
  const proto =
    forwarded === "https" || forwarded === "http"
      ? forwarded
      : req.secure
        ? "https"
        : "http";
  return `${proto}://${host}`;
}

function cmsSlugFromPath(pathname: string): string {
  return pathname.replace(/^\/cms\/?/i, "").split("/")[0] || "";
}

export function spaPageMeta(
  pathname: string,
  query: Request["query"],
  req: Request,
): SpaPageMeta {
  if (/^\/comments/i.test(pathname)) {
    const t = query.title;
    const title =
      typeof t === "string" ? t.replace(/_/g, " ") : "Comments";
    return {
      title: `${title} | Watchcast`,
      description: DEFAULT_SPA_DESCRIPTION,
    };
  }
  if (/^\/monitor/i.test(pathname)) {
    return { title: "Monitor | Watchcast", description: DEFAULT_SPA_DESCRIPTION };
  }
  if (/^\/tnc/i.test(pathname)) {
    return {
      title: "Bible English Search | Watchcast",
      description: DEFAULT_SPA_DESCRIPTION,
    };
  }
  if (/^\/cms\//i.test(pathname)) {
    const slug = cmsSlugFromPath(pathname);
    const pageId = slug ? cmsPages.resolveCmsPageId(slug) : null;
    if (!pageId || !cmsStudio.cmsSlugIsPublished(serverPublicDir, slug)) {
      return {
        title: "CMS page not found | Watchcast",
        description: DEFAULT_SPA_DESCRIPTION,
        httpStatus: 404,
      };
    }
    const meta = cmsStudio.getPageMetaForSlug(serverPublicDir, slug);
    const origin = requestOrigin(req);
    return {
      title: cmsStudio.cmsOgTitle(serverPublicDir, slug),
      description:
        (meta?.description && meta.description.trim()) ||
        meta?.title ||
        DEFAULT_SPA_DESCRIPTION,
      htmlLang: meta?.lang,
      htmlDir: meta?.dir,
      ogUrl: `${origin}/cms/${slug}`,
    };
  }
  return { title: "WatchCast", description: DEFAULT_SPA_DESCRIPTION };
}

/** @deprecated use spaPageMeta */
export function spaOgTitle(pathname: string, query: Request["query"]): string {
  const stubReq = { query, headers: {}, secure: false } as Request;
  return spaPageMeta(pathname, query, stubReq).title;
}

export function replaceHtml(
  req: Request,
  data: string,
  meta: SpaPageMeta,
): string {
  let html = data.replace(/\$OG_TITLE/g, escapeHtmlAttr(meta.title));
  html = html.replace(/\$OG_DESCRIPTION/g, escapeHtmlAttr(meta.description));
  html = html.replace(/\$OG_IMAGE/g, "/images/WC_Logo-400x400.png");
  html = html.replace(/\$LOCALHOST/g, req.headers.host ?? "localhost");
  html = html.replace(
    /href=["'][^"']*favicon\.ico["']/g,
    'href="/images/WC_Logo.png"',
  );

  if (meta.htmlLang) {
    html = html.replace(/<html\s+lang="[^"]*"/i, `<html lang="${escapeHtmlAttr(meta.htmlLang)}"`);
  }
  if (meta.htmlDir) {
    if (/<html[^>]*\sdir="/i.test(html)) {
      html = html.replace(
        /(<html[^>]*)\sdir="[^"]*"/i,
        `$1 dir="${escapeHtmlAttr(meta.htmlDir)}"`,
      );
    } else {
      html = html.replace(/<html/i, `<html dir="${escapeHtmlAttr(meta.htmlDir)}"`);
    }
  }

  if (meta.ogUrl) {
    const ogUrl = escapeHtmlAttr(meta.ogUrl);
    html = html.replace(/<meta\s+property="og:url"[^>]*>/i, "");
    html = html.replace(
      /<meta\s+property="og:type"[^>]*>/i,
      "",
    );
    html = html.replace(/<meta\s+property="fb:app_id"[^>]*>/i, "");
    html = html.replace(
      /<meta\s+property="og:image"/i,
      `<meta property="og:type" content="website" />\n    <meta property="fb:app_id" content="${FB_APP_ID}" />\n    <meta property="og:url" content="${ogUrl}" />\n    <meta property="og:image"`,
    );
    if (!/<link\s+rel="canonical"/i.test(html)) {
      html = html.replace(
        /<\/head>/i,
        `    <link rel="canonical" href="${ogUrl}" />\n  </head>`,
      );
    }
  }

  return html;
}

export function buildSpaHtml(template: string, req: Request): {
  html: string;
  status: number;
} {
  const pathname = requestPathname(req);
  const meta = spaPageMeta(pathname, req.query, req);
  return {
    html: replaceHtml(req, template, meta),
    status: meta.httpStatus ?? 200,
  };
}