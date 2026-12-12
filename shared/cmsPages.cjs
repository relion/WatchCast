/** CMStudio URL slugs, aliases, and optional metadata (loaded from JSON). */

const fs = require("fs");
const path = require("path");

const registryPath = path.join(__dirname, "cmsPageRegistry.json");
const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));

const CMS_SLUG_ALIASES = registry.slugAliases || {};
const CMS_PAGE_META = registry.pageMeta || {};

function isValidCmsSlug(slug) {
  return (
    typeof slug === "string" &&
    /^[A-Za-z0-9_.-]+$/.test(slug) &&
    !slug.includes("..")
  );
}

function isValidCmsPageId(pageId) {
  return isValidCmsSlug(pageId);
}

function resolveCmsPageId(slug) {
  if (!isValidCmsSlug(slug)) return null;
  return CMS_SLUG_ALIASES[slug] ?? slug;
}

function getCmsPageMeta(slug) {
  const pageId = resolveCmsPageId(slug);
  if (!pageId) return null;
  const override = CMS_PAGE_META[slug] || CMS_PAGE_META[pageId] || {};
  return {
    slug,
    pageId,
    title: override.title || pageId.replace(/_/g, " "),
    lang: override.lang || "en",
    dir: override.dir || "ltr",
    description: override.description || "",
  };
}

function cmsOgTitle(slug) {
  const meta = getCmsPageMeta(slug);
  if (!meta) return "CMS | Watchcast";
  return `${meta.title} | Watchcast`;
}

module.exports = {
  CMS_SLUG_ALIASES,
  CMS_PAGE_META,
  isValidCmsSlug,
  isValidCmsPageId,
  resolveCmsPageId,
  getCmsPageMeta,
  cmsOgTitle,
};