/** URL slug → CMStudio JSON id (basename) + optional metadata. */
import registry from "../../../shared/cmsPageRegistry.json";

const CMS_SLUG_ALIASES = registry.slugAliases || {};
const CMS_PAGE_META = registry.pageMeta || {};

export const CMS_PAGES = CMS_PAGE_META;

export function isValidCmsSlug(slug) {
  return (
    typeof slug === "string" &&
    /^[A-Za-z0-9_.-]+$/.test(slug) &&
    !slug.includes("..")
  );
}

export function resolveCmsPageId(slug) {
  if (!isValidCmsSlug(slug)) return null;
  return CMS_SLUG_ALIASES[slug] ?? slug;
}

export function getCmsPageConfig(slug) {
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

export const CMS_GOOGLE_CLIENT_ID =
  "62536932498-tgafojshv3bvjsahiodee44is1jh0tas.apps.googleusercontent.com";

export const CMS_EDITOR_EMAILS = ["aryeh.tuchfeld@gmail.com"];

export const CMS_VID_WIDTH = 480;