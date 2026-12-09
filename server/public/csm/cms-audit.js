/** Fire-and-forget CMS operator actions → POST /api/cms/operator-event (server event log). */

function cmsVideoContext(v) {
  if (!v || !v.json) {
    return {};
  }
  var title = v.json.h1 || v.json.GId || v.id || "";
  return {
    videoIndex: v.v_i,
    videoElementId: v.id || null,
    title: title,
  };
}

function cmsOperatorLog(action, meta) {
  if (!action) {
    return;
  }
  var editor = null;
  if (
    typeof google_user_profile !== "undefined" &&
    google_user_profile &&
    google_user_profile.getEmail
  ) {
    editor = google_user_profile.getEmail();
  }
  var payload = {
    pageId: typeof page_id !== "undefined" ? page_id : null,
    action: action,
    meta: meta || {},
    editorEmail: editor,
  };
  try {
    fetch("/api/cms/operator-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(function () {});
  } catch (e) {}
}

function cmsFormatTimeSec(sec) {
  if (typeof Number !== "undefined" && Number.prototype.toHHMMSS) {
    return Number(sec).toHHMMSS(true);
  }
  return String(sec);
}