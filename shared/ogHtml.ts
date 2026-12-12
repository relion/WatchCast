import type { Request } from "express";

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
    const labels: Record<string, string> = {
      Aryeh_FL_Songs: "Aryeh FL Songs | Watchcast",
      React_and_MongoDB_Tutorials: "React & MongoDB tutorials | Watchcast",
      Peaceful_Warrior_2006_Edited: "Peaceful Warrior | Watchcast",
    };
    return labels[slug] || "CMS | Watchcast";
  }
  return "WatchCast";
}