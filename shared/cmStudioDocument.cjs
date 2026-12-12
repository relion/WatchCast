/** CMStudio JSON: page fields + videos[], or legacy bare array. */

function defaultPageMeta(pageId) {
  return {
    title: String(pageId || "CMS").replace(/_/g, " "),
    lang: "en",
    dir: "ltr",
    description: "",
  };
}

function parseCmStudioDocument(raw, pageId) {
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

function serializeCmStudioDocument(meta, videos) {
  return {
    title: meta.title,
    lang: meta.lang,
    dir: meta.dir,
    description: meta.description ?? "",
    videos,
  };
}

module.exports = {
  defaultPageMeta,
  parseCmStudioDocument,
  serializeCmStudioDocument,
};