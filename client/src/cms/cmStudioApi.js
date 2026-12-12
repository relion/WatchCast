export function cmStudioJsonUrl(pageId) {
  return `${window.location.origin}/DATA/CMStudio/${encodeURIComponent(pageId)}.json`;
}

export class CmStudioNotFoundError extends Error {
  constructor(pageId) {
    super(`CMStudio not found: ${pageId}`);
    this.name = "CmStudioNotFoundError";
    this.pageId = pageId;
  }
}

export async function loadCmStudioVideos(pageId) {
  const res = await fetch(`${cmStudioJsonUrl(pageId)}?_=${Date.now()}`);
  if (res.status === 404) {
    throw new CmStudioNotFoundError(pageId);
  }
  if (!res.ok) {
    throw new Error(`CMStudio load failed: ${res.status}`);
  }
  const text = await res.text();
  if (text === "does_not_exists") {
    return [];
  }
  return JSON.parse(text);
}

export async function saveCmStudioVideos(pageId, videos, editorEmail) {
  const headers = {
    "Content-Type": "application/json",
  };
  if (editorEmail) {
    headers["X-CMS-Editor-Email"] = editorEmail;
  }
  const res = await fetch(cmStudioJsonUrl(pageId), {
    method: "POST",
    headers,
    body: JSON.stringify(videos),
  });
  if (!res.ok) {
    throw new Error(`CMStudio save failed: ${res.status}`);
  }
}