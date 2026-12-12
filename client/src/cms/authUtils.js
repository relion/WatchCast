import { CMS_EDITOR_EMAILS } from "./config.js";

export function cmsNormalizeEmail(email) {
  return (email || "").trim().toLowerCase();
}

export function cmsIsEditorEmail(email) {
  return CMS_EDITOR_EMAILS.includes(cmsNormalizeEmail(email));
}

export function cmsIsLocalhost() {
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

export function cmsUrlHasEditParam() {
  try {
    return new URLSearchParams(window.location.search).get("edit") === "1";
  } catch {
    return false;
  }
}

export function cmsLocalhostEditQuery() {
  return cmsIsLocalhost() && cmsUrlHasEditParam();
}

/** May show and use the "Enable editing" toggle (localhost ?edit=1 or authorized Google user). */
export function cmsCanUseEditToggle(profile) {
  return cmsMayEditWithAccount(profile?.email ?? "");
}

export function cmsMayEditWithAccount(email) {
  if (cmsIsEditorEmail(email)) return true;
  if (cmsIsLocalhost() && cmsUrlHasEditParam()) return true;
  return false;
}

export function cmsParseGoogleJwt(token) {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    let base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const pad = base64.length % 4;
    if (pad) base64 += "====".slice(0, 4 - pad);
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}