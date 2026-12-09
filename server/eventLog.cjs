"use strict";

const fs = require("fs");
const path = require("path");

const projectRoot = path.join(__dirname, "..");
const accessLogPath = path.join(projectRoot, "info.log");
const eventLogsDir = path.join(projectRoot, "logs");

function formatJerusalemTs(date) {
  const formatted = date.toLocaleString("sv-SE", { timeZone: "Asia/Jerusalem" });
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jerusalem",
    timeZoneName: "shortOffset",
  }).formatToParts(date);
  const tzPart = parts.find((p) => p.type === "timeZoneName")?.value ?? "GMT+02";
  const match = tzPart.match(/GMT([+-])(\d+)/);
  const offset = match ? match[1] + match[2].padStart(2, "0") : "+02";
  return formatted + offset;
}

function jerusalemDateYmd(date = new Date()) {
  return date.toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
}

function eventLogPathForDate(date = new Date()) {
  return path.join(eventLogsDir, `events-${jerusalemDateYmd(date)}.log`);
}

function wsLogPathForDate(date = new Date()) {
  return path.join(eventLogsDir, `ws-${jerusalemDateYmd(date)}.log`);
}

let eventLogsDirReady = null;
function ensureEventLogsDir() {
  if (!eventLogsDirReady) {
    eventLogsDirReady = fs.promises
      .mkdir(eventLogsDir, { recursive: true })
      .then(() => undefined);
  }
  return eventLogsDirReady;
}

function appendJsonLogLine(logPath, entry) {
  void ensureEventLogsDir()
    .then(() => fs.promises.appendFile(logPath, `${JSON.stringify(entry)}\n`))
    .catch(() => undefined);
}

/** Low-frequency events: pages, server, Facebook (not WebSocket). */
function appendEventLog(entry) {
  appendJsonLogLine(eventLogPathForDate(), entry);
}

/** WebSocket: connect, close, messages, rooms, broadcasts, first_request. */
function appendWsEventLog(entry) {
  appendJsonLogLine(wsLogPathForDate(), entry);
}

function logServerEvent(type, meta) {
  const entry = {
    ts: formatJerusalemTs(new Date()),
    ip: "server",
    type,
    path: "/",
  };
  if (meta && typeof meta === "object") {
    entry.meta = meta;
  }
  appendEventLog(entry);
}

function getClientIp(req) {
  const forwardedFor = req.headers["x-forwarded-for"];
  if (Array.isArray(forwardedFor)) {
    return forwardedFor[0] ?? "unknown";
  }
  if (typeof forwardedFor === "string") {
    return forwardedFor.split(",")[0]?.trim() || "unknown";
  }
  return (
    req.socket?.remoteAddress ||
    req.connection?.remoteAddress ||
    req.ip ||
    "unknown"
  );
}

function decodePathForLog(p) {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
}

function appendAccessLog(req) {
  const clientIp = getClientIp(req);
  const target = req.originalUrl || req.url || "";
  const line = `${formatJerusalemTs(new Date())} ${req.method} ${target} ip=${clientIp}\n`;
  void fs.promises.appendFile(accessLogPath, line).catch(() => undefined);
}

function requestPathname(req) {
  const raw = req.path || (req.url || "").split("?")[0] || "/";
  return raw.startsWith("/") ? raw : `/${raw}`;
}

function shouldLogPageEvent(req) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return false;
  }
  const p = requestPathname(req);
  if (p.startsWith("/ws")) {
    return false;
  }
  if (
    p.startsWith("/@") ||
    p.startsWith("/src/") ||
    p.startsWith("/node_modules/") ||
    p.includes("__vite")
  ) {
    return false;
  }
  if (/\.[a-z0-9]{1,8}$/i.test(p)) {
    const ext = p.slice(p.lastIndexOf(".") + 1).toLowerCase();
    const staticExt = new Set([
      "js",
      "css",
      "map",
      "png",
      "jpg",
      "jpeg",
      "gif",
      "webp",
      "ico",
      "svg",
      "woff",
      "woff2",
      "ttf",
      "mp3",
      "mp4",
      "json",
      "txt",
      "xml",
    ]);
    if (staticExt.has(ext)) {
      return false;
    }
  }
  return true;
}

function logHttpPageEvent(req) {
  if (!shouldLogPageEvent(req)) {
    return;
  }
  const ua = req.headers["user-agent"] || "";
  appendEventLog({
    ts: formatJerusalemTs(new Date()),
    ip: getClientIp(req),
    type: "page_view",
    path: decodePathForLog(requestPathname(req)),
    meta: {
      method: req.method,
      ...(ua ? { userAgent: ua.slice(0, 160) } : {}),
    },
  });
}

function isFacebookCrawler(userAgent) {
  return /facebookexternalhit|Facebot/i.test(userAgent || "");
}

function logFacebookCrawler(req) {
  const ua = req.headers["user-agent"] || "";
  appendEventLog({
    ts: formatJerusalemTs(new Date()),
    ip: getClientIp(req),
    type: "facebook_crawler",
    path: decodePathForLog(requestPathname(req)),
    meta: {
      userAgent: ua.slice(0, 200),
      url: req.originalUrl || req.url,
    },
  });
}

/**
 * WebSocket lifecycle / message (no full typing text or comment bodies).
 * @param {"connect"|"message"|"close"} kind
 */
function logWebSocketEvent(clientIp, kind, pathLabel, meta) {
  const safePath = decodePathForLog(pathLabel || "/ws");
  const entry = {
    ts: formatJerusalemTs(new Date()),
    ip: clientIp || "unknown",
    type: "ws_" + kind,
    path: safePath,
    ...(meta && typeof meta === "object" ? { meta } : {}),
  };
  appendWsEventLog(entry);
}

/** Room status, broadcasts, first_request — WS-adjacent detail (same ws-*.log file). */
function logWsDetail(type, meta, clientIp) {
  const entry = {
    ts: formatJerusalemTs(new Date()),
    ip: clientIp || "server",
    type,
    path: "/ws",
  };
  if (meta && typeof meta === "object") {
    entry.meta = meta;
  }
  appendWsEventLog(entry);
}

module.exports = {
  appendAccessLog,
  appendEventLog,
  appendWsEventLog,
  logServerEvent,
  getClientIp,
  decodePathForLog,
  logHttpPageEvent,
  isFacebookCrawler,
  logFacebookCrawler,
  logWebSocketEvent,
  logWsDetail,
  formatJerusalemTs,
};