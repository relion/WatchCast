import { formatTimeSec } from "./formatTime.js";

export function cmsVideoContext(videoIndex, videoElementId, item) {
  const title = item.h1 || item.GId || videoElementId;
  return {
    videoIndex,
    videoElementId,
    title,
  };
}

export function cmsOperatorLog(pageId, action, meta, editorEmail, urlSlug) {
  if (!action) return;
  const payload = {
    pageId,
    action,
    meta: meta || {},
    editorEmail: editorEmail || undefined,
    urlSlug: urlSlug || undefined,
    cmsPath: urlSlug ? `/cms/${urlSlug}` : undefined,
  };
  try {
    fetch("/api/cms/operator-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    /* ignore */
  }
}

export function playMeta(videoIndex, videoElementId, item, timeSec) {
  return {
    ...cmsVideoContext(videoIndex, videoElementId, item),
    timeSec,
    timeLabel: formatTimeSec(timeSec),
  };
}