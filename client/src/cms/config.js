/** URL slug === CMStudio JSON basename under server/public/DATA/CMStudio/. */

export function isValidCmsSlug(slug) {
  return (
    typeof slug === "string" &&
    /^[A-Za-z0-9_.-]+$/.test(slug) &&
    !slug.includes("..")
  );
}

export function resolveCmsPageId(slug) {
  if (!isValidCmsSlug(slug)) return null;
  return slug;
}

export function getCmsPageConfig(slug) {
  const pageId = resolveCmsPageId(slug);
  if (!pageId) return null;
  return { slug, pageId };
}

export const CMS_GOOGLE_CLIENT_ID =
  "62536932498-tgafojshv3bvjsahiodee44is1jh0tas.apps.googleusercontent.com";

export const CMS_EDITOR_EMAILS = ["aryeh.tuchfeld@gmail.com"];

export const CMS_VID_WIDTH = 480;