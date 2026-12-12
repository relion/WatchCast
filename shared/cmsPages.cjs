/** URL slug validation (slug === CMStudio JSON basename). */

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
  return slug;
}

module.exports = {
  isValidCmsSlug,
  isValidCmsPageId,
  resolveCmsPageId,
};