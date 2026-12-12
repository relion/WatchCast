function defaultPageMeta(pageId) {
  return {
    title: String(pageId || "CMS").replace(/_/g, " "),
    lang: "en",
    dir: "ltr",
    description: "",
  };
}

export function parseCmStudioDocument(raw, pageId) {
  const data = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (Array.isArray(data)) {
    return {
      meta: defaultPageMeta(pageId),
      videos: data,
    };
  }
  if (!data || typeof data !== "object") {
    return {
      meta: defaultPageMeta(pageId),
      videos: [],
    };
  }
  const videos = Array.isArray(data.videos) ? data.videos : [];
  const base = defaultPageMeta(pageId);
  return {
    meta: {
      title: typeof data.title === "string" && data.title ? data.title : base.title,
      lang: typeof data.lang === "string" && data.lang ? data.lang : base.lang,
      dir: typeof data.dir === "string" && data.dir ? data.dir : base.dir,
      description:
        typeof data.description === "string" ? data.description : base.description,
    },
    videos,
  };
}

export function serializeCmStudioDocument(meta, videos) {
  return {
    title: meta.title,
    lang: meta.lang,
    dir: meta.dir,
    description: meta.description ?? "",
    videos,
  };
}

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

export async function loadCmStudioPage(pageId) {
  const res = await fetch(`${cmStudioJsonUrl(pageId)}?_=${Date.now()}`);
  if (res.status === 404) {
    throw new CmStudioNotFoundError(pageId);
  }
  if (!res.ok) {
    throw new Error(`CMStudio load failed: ${res.status}`);
  }
  const text = await res.text();
  if (text === "does_not_exists") {
    throw new CmStudioNotFoundError(pageId);
  }
  return parseCmStudioDocument(text, pageId);
}

/** @deprecated use loadCmStudioPage */
export async function loadCmStudioVideos(pageId) {
  const { videos } = await loadCmStudioPage(pageId);
  return videos;
}

export async function saveCmStudioPage(pageId, meta, videos, editorEmail) {
  const headers = {
    "Content-Type": "application/json",
  };
  if (editorEmail) {
    headers["X-CMS-Editor-Email"] = editorEmail;
  }
  const body = serializeCmStudioDocument(meta, videos);
  const res = await fetch(cmStudioJsonUrl(pageId), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`CMStudio save failed: ${res.status}`);
  }
}

export async function saveCmStudioVideos(pageId, videos, editorEmail, meta) {
  const docMeta = meta ?? defaultPageMeta(pageId);
  await saveCmStudioPage(pageId, docMeta, videos, editorEmail);
}