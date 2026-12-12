import { createRequire } from "node:module";
import path from "node:path";
import type { Request } from "express";

/** Runtime paths from repo root (PM2/npm start cwd), not from bundled dist/index.js. */
const projectRoot = process.cwd();
const serverRequire = createRequire(path.join(projectRoot, "package.json"));
const serverPublicDir = path.join(projectRoot, "server", "public");
const cmsStudio = serverRequire("./server/cmsStudioPages.cjs") as {
  cmsOgTitle: (serverPublicDir: string, slug: string) => string;
  cmsSlugIsPublished: (serverPublicDir: string, slug: string) => boolean;
};
const cmsPages = serverRequire("./shared/cmsPages.cjs") as {
  resolveCmsPageId: (slug: string) => string | null;
};

export function replaceHtml(
  req: Request,
  data: string,
  title: string,
  description: string,
): string {
  let html = data.replace(/\$OG_TITLE/g, title);
  html = html.replace(/\$OG_DESCRIPTION/g, description);
  html = html.replace(/\$OG_IMAGE/g, "/images/WC_Logo-400x400.png");
  html = html.replace(/\$LOCALHOST/g, req.headers.host ?? "localhost");
  html = html.replace(
    /href=["'][^"']*favicon\.ico["']/g,
    'href="/images/WC_Logo.png"',
  );
  return html;
}

export function spaOgTitle(pathname: string, query: Request["query"]): string {
  if (/^\/comments/i.test(pathname)) {
    const t = query.title;
    const title =
      typeof t === "string" ? t.replace(/_/g, " ") : "Comments";
    return `${title} | Watchcast`;
  }
  if (/^\/monitor/i.test(pathname)) return "Monitor | Watchcast";
  if (/^\/tnc/i.test(pathname)) return "Bible English Search | Watchcast";
  if (/^\/cms\//i.test(pathname)) {
    const slug = pathname.replace(/^\/cms\/?/i, "").split("/")[0] || "";
    if (slug && cmsPages.resolveCmsPageId(slug)) {
      if (!cmsStudio.cmsSlugIsPublished(serverPublicDir, slug)) {
        return "CMS page not found | Watchcast";
      }
      return cmsStudio.cmsOgTitle(serverPublicDir, slug);
    }
    return "CMS page not found | Watchcast";
  }
  return "WatchCast";
}