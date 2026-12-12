const fs = require("fs");
const path = require("path");
const cms = require("../shared/cmsPages.cjs");
const { parseCmStudioDocument } = require("../shared/cmStudioDocument.cjs");

function cmStudioDir(serverPublicDir) {
  return path.join(serverPublicDir, "DATA", "CMStudio");
}

function cmStudioJsonPath(serverPublicDir, pageId) {
  if (!cms.isValidCmsPageId(pageId) || /old/i.test(pageId)) {
    return null;
  }
  return path.join(cmStudioDir(serverPublicDir), pageId + ".json");
}

function cmStudioJsonExists(serverPublicDir, pageId) {
  const fp = cmStudioJsonPath(serverPublicDir, pageId);
  return Boolean(fp && fs.existsSync(fp));
}

/** True when /cms/:slug should be served (JSON present on disk). */
function cmsSlugIsPublished(serverPublicDir, slug) {
  const pageId = cms.resolveCmsPageId(slug);
  if (!pageId) return false;
  return cmStudioJsonExists(serverPublicDir, pageId);
}

function listCmStudioPageIds(serverPublicDir) {
  const dir = cmStudioDir(serverPublicDir);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".json") && !/old/i.test(name))
    .map((name) => name.slice(0, -5))
    .filter((id) => cms.isValidCmsPageId(id));
}

function readCmStudioPage(serverPublicDir, pageId) {
  const fp = cmStudioJsonPath(serverPublicDir, pageId);
  if (!fp || !fs.existsSync(fp)) return null;
  const raw = fs.readFileSync(fp, "utf8");
  return parseCmStudioDocument(raw, pageId);
}

function getPageMetaForSlug(serverPublicDir, slug) {
  const pageId = cms.resolveCmsPageId(slug);
  if (!pageId) return null;
  const doc = readCmStudioPage(serverPublicDir, pageId);
  return doc?.meta ?? null;
}

function cmsLegacyRedirectSlugs(serverPublicDir) {
  return listCmStudioPageIds(serverPublicDir);
}

function cmsOgTitle(serverPublicDir, slug) {
  const meta = getPageMetaForSlug(serverPublicDir, slug);
  if (!meta?.title) return "CMS | Watchcast";
  return `${meta.title} | Watchcast`;
}

function cmsNotFoundHtml(slug) {
  const safe = String(slug || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>CMS page not found | WatchCast</title>
  <style>
    body { font-family: system-ui, sans-serif; margin: 2rem; color: #1a1a2e; }
    a { color: #003d8f; }
  </style>
</head>
<body>
  <h1>404 — CMS page not found</h1>
  <p>No CMStudio data for <code>/cms/${safe}</code>.</p>
  <p><a href="/">Back to WatchCast home</a></p>
</body>
</html>`;
}

module.exports = {
  cmStudioJsonPath,
  cmStudioJsonExists,
  cmsSlugIsPublished,
  listCmStudioPageIds,
  readCmStudioPage,
  getPageMetaForSlug,
  cmsLegacyRedirectSlugs,
  cmsNotFoundHtml,
  cmsOgTitle,
};