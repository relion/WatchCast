// Load environment variables from project root .env file
const envPath = require("path").join(__dirname, "..", ".env");
const envResult = require("dotenv").config({ path: envPath });
var os = require("os");
const eventLog = require("./eventLog.cjs");
function wcLog(...args) {
  console.log(`[${eventLog.formatJerusalemTs(new Date())}]`, ...args);
}
function wcWarn(...args) {
  console.warn(`[${eventLog.formatJerusalemTs(new Date())}]`, ...args);
}
if (envResult.error) {
  wcWarn(`⚠ Warning: Could not load .env file from ${envPath}:`, envResult.error.message);
} else if (envResult.parsed) {
  const loadedVars = Object.keys(envResult.parsed).length;
  wcLog(`✓ Loaded ${loadedVars} variable(s) from .env file`);
}
const VERBOSE_WS_CONSOLE = process.env.VERBOSE_WS_CONSOLE === "true";
function wsConsoleLog(...args) {
  if (VERBOSE_WS_CONSOLE) {
    wcLog(...args);
  }
}
wcLog(`WatchCast Server has Started on ${os.hostname()} ...`);
eventLog.logServerEvent("server_start", {
  hostname: os.hostname(),
  nodeEnv: process.env.NODE_ENV ?? "undefined",
});
const fs = require("fs");
const path = require("path");
const cmsPages = require(path.join(__dirname, "..", "shared", "cmsPages.cjs"));
const cmsStudio = require("./cmsStudioPages.cjs");
const dateFormat = require("dateformat");
const DB_MONGO_LOCAL_PORT = process.env.DB_MONGO_LOCAL_PORT || 27017;

var MongoClient = require("mongodb").MongoClient;
var mongo_url = `mongodb://${process.env.DB_MONGO_AUTH}localhost:${DB_MONGO_LOCAL_PORT}/`;

const session = require("express-session");
const MongoStore = require("connect-mongo");

var nodemailer = require("nodemailer");
var smtpTransport = require("nodemailer-smtp-transport");
let transporter = nodemailer.createTransport(
  smtpTransport({
    service: "gmail",
    auth: {
      user: process.env.ADMIN_GMAIL,
      pass: process.env.ADMIN_GMAIL_PWD,
    },
  })
);

function sendmail(from, to, subject, text) {
  transporter.sendMail(
    {
      from: from,
      to: to,
      subject: subject,
      text: text,
    },
    function (error, info) {
      if (error) {
        wcLog(
          "Failed to send mail: from: " + from + " to: " + to + " " + error
        );
      } else {
        wcLog("Email sent. " + info.response);
      }
    }
  );
}

function getServerPublicIpv4List() {
  var ips = [];
  var nets = os.networkInterfaces();
  for (var ifName in nets) {
    var ifaces = nets[ifName];
    if (!ifaces) continue;
    for (var i = 0; i < ifaces.length; i++) {
      var addr = ifaces[i];
      var isIpv4 = addr.family === "IPv4" || String(addr.family) === "4";
      if (isIpv4 && !addr.internal) {
        ips.push(addr.address);
      }
    }
  }
  return ips;
}

// Email notification on server start (optional, controlled by environment)
if (process.env.SEND_STARTUP_EMAIL === "true") {
  var startupHostname = os.hostname();
  var startupIps = getServerPublicIpv4List();
  var startupIpLine =
    startupIps.length > 0 ? startupIps.join(", ") : "(no non-loopback IPv4)";
  sendmail(
    "WatchCast Sever <watchcast.project@gmail.com>",
    "Aryeh Tuchfeld <faithbit@gmail.com>",
    "WatchCast started on " + startupHostname,
    "Hostname: " +
      startupHostname +
      "\nServer IPv4: " +
      startupIpLine +
      "\nPORT: " +
      (process.env.PORT || "8089")
  );
}

var tnc = require("./tnc.cjs");

const faithbit_db_name = "faithbit";
var fb_dbo;
MongoClient.connect(
  mongo_url,
  { useUnifiedTopology: true },
  function (err, db) {
    if (err) throw "Failed to connect to mongoDB: " + err;
    tnc.set_books_dbo(db.db("Books"));
    fb_dbo = db.db(faithbit_db_name);
    const mongoLogUrl = mongo_url.replace(/(?<=:)[^:]+(?=@)/, "xx");
    wcLog(`MongoDB is connected on: ` + mongoLogUrl);
    eventLog.logServerEvent("mongo_connected", { url: mongoLogUrl });
  }
);

const url = require("url");
const express = require("express");
const http_server = express();
// Use environment variable PORT with safe default 8089 for non-privileged port (matches frontend expectation)
const port = process.env.PORT || 8089;
if (process.env.PORT) {
  wcLog(`PORT from environment (.env file): ${process.env.PORT}`);
} else {
  wcLog(`PORT not set in environment, using default: ${port}`);
}
http_server.set("port", port);

http_server.use((req, res, next) => {
  eventLog.appendAccessLog(req);
  const userAgent = req.headers["user-agent"] || "";
  if (eventLog.isFacebookCrawler(userAgent)) {
    eventLog.logFacebookCrawler(req);
  }
  eventLog.logHttpPageEvent(req);
  next();
});

// CORS middleware - allow requests from frontend
http_server.use((req, res, next) => {
  // Allow requests from localhost:3001 (React dev server) and other origins
  const origin = req.headers.origin;
  if (origin && (origin.includes('localhost') || origin.includes('127.0.0.1'))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*'); // In production, specify exact origins
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS, PATCH');
  res.setHeader('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization, content-type');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours
  
  // Handle preflight requests
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }
  next();
});

http_server.use(express.text({ type: "text/html" }));
http_server.use(express.json());
http_server.use(express.urlencoded({ extended: false }));

// Validate SESSION_SECRET - required for express-session
const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  console.error("ERROR: SESSION_SECRET environment variable is required!");
  console.error("Please set SESSION_SECRET in your .env file or environment variables.");
  console.error("Example: SESSION_SECRET=your-random-secret-key-here");
  if (process.env.NODE_ENV === "production") {
    process.exit(1);
  } else {
    console.warn("WARNING: Using default session secret for development. This is insecure for production!");
  }
}

http_server.use(
  session({
    secret: sessionSecret || "default-dev-secret-change-in-production",
    resave: false,
    saveUninitialized: true,
    store: MongoStore.create({
      mongoUrl: mongo_url,
      dbName: faithbit_db_name,
      mongoOptions: { useUnifiedTopology: true },
      // collectionName: "sessions",
    }),
    cookie: { maxAge: 1000 * 60 * 60 * 24 /* one day */ },
  })
);

const projectRoot = path.resolve(__dirname, "..");
const clientPublicDir = path.join(projectRoot, "client", "public");

// Templates directory for server-side HTML templates
const templatesDir = path.join(__dirname, "templates");

const uuidv1 = require("uuid/v1");

const WebSocket = require("ws");

// WebSocket will be attached to HTTP server below (after server creation)
// Uses path-based routing (no separate port needed)
const ws_path = process.env.WS_PATH || "/ws";

var ws_by_id = {};
var all_participants = {};
var browsers_ids_by_title = {};
browsers_ids_by_title["/Monitor/"] = {};

var last_rooms_status = undefined;

function check_rooms_status() {
  var res = {};
  var rooms_titles = Object.keys(browsers_ids_by_title);
  for (var i = 0; i < rooms_titles.length; i++) {
    var room_title = rooms_titles[i];
    res[room_title] = [];
    var room_browsers_ids = Object.keys(browsers_ids_by_title[room_title]);
    for (j = 0; j < room_browsers_ids.length; j++) {
      var x = all_participants[room_browsers_ids[j]];
      if (x != null) {
        res[room_title].push(x);
      }
    }
  }

  var current_rooms_status = JSON.stringify(res);

  if (last_rooms_status != current_rooms_status) {
    last_rooms_status = current_rooms_status;
    eventLog.logWsDetail("ws_rooms_status", { rooms_status: res });
    wsConsoleLog(`Rooms Status Changed: ${current_rooms_status}`);
    broadcast("/Monitor/", null, {
      op: "rooms_status_changed",
      rooms_status: current_rooms_status,
    });
  }

  setTimeout(check_rooms_status, 2000);
}
setTimeout(check_rooms_status, 2000);

// ws@7 ignores WebSocket.Server pingInterval — use explicit ping/pong (see ws README).
const WS_HEARTBEAT_MS = 25000;

function markWebSocketAlive(ws) {
  ws.isAlive = true;
  ws.on("pong", function () {
    ws.isAlive = true;
  });
}

function wsLogPath(ws, json) {
  return ws.room_title || (json && json.room_title) || "/ws";
}

function wsLogMessageMeta(json, ws, sender_name) {
  var meta = { op: json.op, browser_id: ws.browser_id };
  if (sender_name) meta.name = sender_name;
  if (json.name) meta.name = json.name;
  if (ws.room_title) meta.room = ws.room_title;
  if (json.room_title) meta.room = json.room_title;
  if (typeof json.entered_message === "string") {
    meta.typingChars = json.entered_message.length;
  }
  return meta;
}

function startWebSocketHeartbeat(wss) {
  const interval = setInterval(function () {
    wss.clients.forEach(function (ws) {
      if (ws.isAlive === false) {
        return ws.terminate();
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, WS_HEARTBEAT_MS);
  wss.on("close", function () {
    clearInterval(interval);
  });
}

// WebSocket server attached to HTTP server (same port, path-based routing).
// noServer + manual upgrade: Vite HMR also uses WebSocket upgrades on the same HTTP server.
function attachWebSockets(httpServer) {
const wss = new WebSocket.Server({
  noServer: true,
});

httpServer.on("upgrade", function (request, socket, head) {
  const pathname = (request.url || "").split("?")[0];
  if (!pathname.startsWith(ws_path)) {
    return; // Vite HMR and other upgrade handlers
  }
  wss.handleUpgrade(request, socket, head, function (ws) {
    wss.emit("connection", ws, request);
  });
});

wcLog(`WebSocket Server is attached to HTTP server, accepting connections on path: ${ws_path}/* (port ${http_server.get("port")})`);

wss.on("error", (error) => {
  console.error("WebSocket server error:", error.message);
});

startWebSocketHeartbeat(wss);

wss.on("connection", function connection(ws, req) {
  markWebSocketAlive(ws);
  // Strip the /ws path prefix from req.url to get the actual app path
  // e.g., "/ws/Comments/" becomes "/Comments/"
  var app_name = req.url.startsWith(ws_path) ? req.url.substring(ws_path.length) : req.url;
  var app_ip = rAddr_to_ip(ws._socket.remoteAddress);
  wsConsoleLog(
    `got WS connection from: ${app_ip} ${app_name} (original URL: ${req.url})`
  );
  var browser_id = uuidv1();
  ws.browser_id = browser_id;
  var ws_connected_json_data = {
    op: "ws_connected",
    browser_id: browser_id,
  };
  ws.send(JSON.stringify(ws_connected_json_data));
  eventLog.logWebSocketEvent(app_ip, "connect", app_name, {
    browser_id: browser_id,
    app: app_name,
    originalUrl: req.url,
  });
  ws_by_id[browser_id] = ws;
  all_participants[browser_id] = {
    ip: rAddr_to_ip(ws._socket.remoteAddress),
  };

  if (app_name == "/Monitor/") {
    ws_by_id[browser_id].room_title = app_name;
    browsers_ids_by_title[app_name][browser_id] = ws;
    var fname = path.join(projectRoot, "client", "src", "aryeh_ip.txt");
    try {
      fs.mkdirSync(path.dirname(fname), { recursive: true });
      fs.writeFileSync(fname, app_ip);
    } catch (ex) {
      console.warn("Monitor: could not write aryeh_ip.txt:", ex.message);
    }
  }

  ws.on("message", function (msg) {
    var json = JSON.parse(msg);
    //
    var sender_name = undefined;
    var p = all_participants[ws.browser_id];
    if (p != undefined) {
      sender_name = p.name;
    }
    wsConsoleLog(
      `got msg from browser_id: ${ws.browser_id} room: \`${ws.room_title}\` op: \`${json.op}\` name: \`${sender_name}\` json.room_title: \`${json.room_title || "undefined"}\``
    );
    var p_ip =
      (all_participants[ws.browser_id] &&
        all_participants[ws.browser_id].ip) ||
      rAddr_to_ip(ws._socket.remoteAddress);
    eventLog.logWebSocketEvent(
      p_ip,
      "message",
      wsLogPath(ws, json),
      wsLogMessageMeta(json, ws, sender_name)
    );
    switch (json.op) {
      case "client_changed_name":
        all_participants[browser_id].name = json.name;
        // Get room_title: first from ws.room_title, then from message, then search
        var room_title = ws.room_title;
        if (!room_title && json.room_title) {
          room_title = json.room_title;
          ws.room_title = room_title;
          // Initialize the room if it doesn't exist
          if (browsers_ids_by_title[room_title] == undefined) {
            browsers_ids_by_title[room_title] = {};
          }
          browsers_ids_by_title[room_title][browser_id] = null;
        }
        // If still undefined, try to find it from browsers_ids_by_title
        if (!room_title) {
          for (var rt in browsers_ids_by_title) {
            if (browsers_ids_by_title[rt][browser_id] !== undefined) {
              room_title = rt;
              ws.room_title = rt;
              break;
            }
          }
        }
        // If still undefined, we can't broadcast - log warning with more details
        if (!room_title) {
          console.warn(`Warning: Cannot broadcast client_changed_name - room_title is undefined for browser_id: ${browser_id}, json.room_title: ${json.room_title}, ws.room_title: ${ws.room_title}`);
          // Don't break - still update the name in all_participants
        } else {
          broadcast(room_title, ws.browser_id, {
            op: json.op,
            browser_id: ws.browser_id,
            name: json.name,
            ip: all_participants[browser_id].ip,
          });
        }
        break;
      case "client_message_entered_changed":
      case "client_message_entered_ceased":
        all_participants[browser_id].entered_message = json.entered_message;
        broadcast(ws.room_title, ws.browser_id, {
          op: json.op,
          browser_id: ws.browser_id,
          entered_message: json.entered_message,
        });
        break;
      case "client_disabled_report_typing":
        all_participants[browser_id].entered_message = json.entered_message;
        broadcast(ws.room_title, ws.browser_id, {
          op: json.op,
          browser_id: ws.browser_id,
        });
        break;
      default:
        throw "websocket received an unsupported message op: `" + json.op + "`";
    }
  });
  ws.on("close", function () {
    var name = all_participants[ws.browser_id].name;
    var close_ip =
      (all_participants[ws.browser_id] &&
        all_participants[ws.browser_id].ip) ||
      rAddr_to_ip(ws._socket.remoteAddress);
    eventLog.logWebSocketEvent(close_ip, "close", wsLogPath(ws, null), {
      browser_id: ws.browser_id,
      room: ws.room_title,
      ...(name ? { name: name } : {}),
    });
    wsConsoleLog(
      "Client disconnected from room: `" +
        ws.room_title +
        "` browser_id: " +
        ws.browser_id +
        (name != undefined ? " name: `" + name + "`" : "")
    );
    delete ws_by_id[browser_id];
    delete all_participants[browser_id];
    var closed_room = ws.room_title;
    if (
      closed_room &&
      browsers_ids_by_title[closed_room] &&
      browsers_ids_by_title[closed_room][browser_id] != undefined
    ) {
      delete browsers_ids_by_title[closed_room][browser_id];
    }
    broadcast(ws.room_title, browser_id, {
      op: "client_left",
      browser_id: browser_id,
    });
  });
});
  return wss;
}

function broadcast(room_title, by_browser_id, data) {
  var bids = browsers_ids_by_title[room_title];
  if (bids == undefined) {
    eventLog.logWsDetail("ws_broadcast_skipped", {
      room: room_title,
      reason: "room_empty_or_unknown",
    });
    wsConsoleLog(
      `in broadcast. room: \`${room_title}\` is Empty. probably because the server restarted. todo...`
    );
    return;
  }
  for (id in bids) {
    var ws = ws_by_id[id];
    if (id != undefined && id != by_browser_id) {
      // lilo
      if (
        ws != undefined &&
        ws.readyState === 1 &&
        (ws.room_title == room_title || room_title == "/Monitor/")
      ) {
        ws.send(JSON.stringify(data)); // '{ "_id": -1, "message": "Hello World2" }'
      }
    }
  }
  var n_other_peers = Math.max(0, Object.keys(bids).length - 1);
  eventLog.logWsDetail("ws_broadcast", {
    op: data.op,
    room: room_title,
    otherPeerCount: n_other_peers,
    ...(by_browser_id ? { from_browser_id: by_browser_id } : {}),
  });
  wsConsoleLog(
    `Broadcasting msg: \`${data.op}\` to room: \`${room_title}\` with ${
      n_other_peers < 1 ? "no" : n_other_peers
    } other peer${n_other_peers === 1 ? "" : "s"}`
  );
}

// Serve robots.txt explicitly (must be before catch-all route)
http_server.get("/robots.txt", (req, res) => {
  const robotsPath = path.join(__dirname, "public", "robots.txt");
  if (fs.existsSync(robotsPath)) {
    res.type('text/plain');
    res.sendFile(robotsPath);
  } else {
    res.status(404).send('robots.txt not found');
  }
});

http_server.get("/", function (req, res) {
  const homeCandidates = [
    path.join(__dirname, "home-page.html"),
    path.join(templatesDir, "pages", "home-page.html"),
  ];
  const filePath = homeCandidates.find((p) => fs.existsSync(p));
  if (!filePath) {
    console.error("home-page.html not found. Tried:", homeCandidates);
    res.status(500).send("Home page template missing");
    return;
  }

  let html = fs.readFileSync(filePath, "utf8");
  html = replace_html(
    req,
    html,
    "WatchCast",
    "This site is meant to serve discussions and real-time chat rooms",
  );
  res.header("Cache-Control", "private, no-cache, no-store, must-revalidate");
  res.send(html);
});

// Static CMS assets (cms, DATA, frequency-test)
const serverPublicDir = path.join(__dirname, "public");

function cmStudioJsonFilePath(pageId) {
  return cmsStudio.cmStudioJsonPath(serverPublicDir, pageId);
}

const cmsEditorEmails = (process.env.CMS_EDITOR_EMAIL || "aryeh.tuchfeld@gmail.com")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

function allowCmStudioJsonWrite(req) {
  const host = (req.hostname || "").toLowerCase();
  if (host === "localhost" || host === "127.0.0.1") return true;
  const ip = req.ip || req.socket?.remoteAddress || "";
  if (ip === "127.0.0.1" || ip === "::1" || ip.includes("127.0.0.1")) {
    return true;
  }
  const headerEmail = (req.get("x-cms-editor-email") || "").trim().toLowerCase();
  return cmsEditorEmails.includes(headerEmail);
}

http_server.get("/DATA/CMStudio/:pageId.json", (req, res) => {
  const fp = cmStudioJsonFilePath(req.params.pageId);
  if (!fp || !fs.existsSync(fp)) {
    res.status(404).type("text/plain").send("does_not_exists");
    return;
  }
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.type("application/json");
  res.sendFile(fp);
});

http_server.post(
  "/DATA/CMStudio/:pageId.json",
  express.text({ type: "*/*", limit: "32mb" }),
  (req, res) => {
    if (!allowCmStudioJsonWrite(req)) {
      res
        .status(403)
        .type("text/plain")
        .send("CMS save denied (localhost or authorized editor email required)");
      return;
    }
    const fp = cmStudioJsonFilePath(req.params.pageId);
    if (!fp) {
      res.status(400).type("text/plain").send("invalid page id");
      return;
    }
    let body =
      typeof req.body === "string"
        ? req.body
        : req.body && typeof req.body === "object"
          ? JSON.stringify(req.body)
          : "";
    if (!body) {
      res.status(400).type("text/plain").send("empty body");
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch (e) {
      res.status(400).type("text/plain").send("invalid json");
      return;
    }
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    const pretty = JSON.stringify(parsed, null, 4);
    fs.writeFile(fp, pretty + "\n", "utf8", (err) => {
      if (err) {
        console.error("CMStudio JSON write failed:", err.message);
        res.status(500).type("text/plain").send(err.message);
        return;
      }
      res.type("application/json").send(JSON.stringify({ ok: true }));
    });
  }
);

http_server.get("/api/cms/check/:slug", (req, res) => {
  const slug = req.params.slug;
  const pageId = cmsPages.resolveCmsPageId(slug);
  if (!pageId) {
    res.status(400).json({ exists: false, error: "invalid_slug" });
    return;
  }
  const exists = cmsStudio.cmStudioJsonExists(serverPublicDir, pageId);
  res.json({ exists, pageId, slug });
});

http_server.post("/api/cms/operator-event", (req, res) => {
  var body = req.body || {};
  var action = body.action;
  if (typeof action !== "string" || !action.trim()) {
    res.status(400).json({ error: "action required" });
    return;
  }
  var meta =
    body.meta && typeof body.meta === "object" ? body.meta : {};
  if (body.editorEmail) {
    meta.editorEmail = body.editorEmail;
  }
  var logPath =
    typeof body.cmsPath === "string" && body.cmsPath.startsWith("/cms/")
      ? body.cmsPath
      : typeof body.urlSlug === "string" && body.urlSlug
        ? "/cms/" + body.urlSlug
        : "/cms/" + (body.pageId || "unknown");
  eventLog.appendEventLog({
    ts: eventLog.formatJerusalemTs(new Date()),
    ip: eventLog.getClientIp(req),
    type: "cms_operator",
    path: logPath,
    meta: Object.assign({ action: action.trim() }, meta),
  });
  res.json({ ok: true });
});

function registerCmsLegacyRedirects(urlSlug) {
  const cmsBase = "/cms/" + urlSlug;
  const legacyCsmBase = "/csm/" + urlSlug;
  http_server.get(legacyCsmBase, (req, res) => {
    res.redirect(301, cmsBase);
  });
  http_server.get(legacyCsmBase + "/", (req, res) => {
    res.redirect(301, cmsBase);
  });
  http_server.get(legacyCsmBase + ".htm", (req, res) => {
    res.redirect(301, cmsBase);
  });
  http_server.get(cmsBase + ".htm", (req, res) => {
    res.redirect(301, cmsBase);
  });
}

cmsStudio.cmsLegacyRedirectSlugs(serverPublicDir).forEach(registerCmsLegacyRedirects);

http_server.get("/cms/:slug", (req, res, next) => {
  const slug = req.params.slug;
  if (!slug || slug.includes(".")) {
    next();
    return;
  }
  if (!cmsStudio.cmsSlugIsPublished(serverPublicDir, slug)) {
    res.status(404).type("text/html").send(cmsStudio.cmsNotFoundHtml(slug));
    return;
  }
  next();
});

http_server.use((req, res, next) => {
  const url = req.originalUrl || req.url || "";
  if (/^\/csm(\/|$|\?)/.test(url)) {
    res.redirect(301, url.replace(/^\/csm/, "/cms"));
    return;
  }
  next();
});

if (fs.existsSync(serverPublicDir)) {
  http_server.use(express.static(serverPublicDir));
  wcLog(`Server public files served from: ${serverPublicDir}`);
}

if (fs.existsSync(clientPublicDir)) {
  http_server.use("/audio", express.static(path.join(clientPublicDir, "audio")));
  http_server.use("/images", express.static(path.join(clientPublicDir, "images")));
  wcLog(`Client public assets served from: ${clientPublicDir}`);
}

// Media directory configurable via MEDIA_DIR environment variable
// Defaults to ../MM (project root) if not specified, allowing future relocation to external storage
// Use path.resolve() to ensure absolute path (required on Windows)
// If MEDIA_DIR is set, resolve relative to project root; default ../MM
const media_dir = process.env.MEDIA_DIR 
  ? path.resolve(projectRoot, process.env.MEDIA_DIR)
  : path.resolve(path.normalize(path.join(__dirname, "..", "MM")));
if (fs.existsSync(media_dir)) {
  http_server.use("/MM", express.static(media_dir));
  wcLog(`Media directory configured at: ${media_dir}`);
} else {
  console.error(`Media directory not found at: ${media_dir}`);
}

// Well-known directory (for SSL verification, etc.)
const wellKnownDir = path.join(__dirname, "..", ".well-known");
if (fs.existsSync(wellKnownDir)) {
  http_server.use("/.well-known", express.static(wellKnownDir));
}

// Test endpoint to verify Facebook crawler can reach the server
http_server.get("/test-facebook-crawler", (req, res) => {
  const userAgent = req.headers['user-agent'] || '';
  const isFacebookCrawler = userAgent.includes('facebookexternalhit') || userAgent.includes('Facebot');
  
  res.json({
    success: true,
    message: 'Server is reachable',
    userAgent: userAgent,
    isFacebookCrawler: isFacebookCrawler,
    timestamp: new Date().toISOString(),
    ip: req.ip || req.connection.remoteAddress
  });
});

http_server.get("/tnc_query", (req, res) => {
  // yishay
  tnc.handle_tnc_query(res);
});

http_server.post("/webhooks", (req, res) => {
  console.log("got webhook message: " + JSON.stringify(req.body));
  // res.redirect("http://84.228.238.88:1300/webhooks");
  res.end();
});

function route_handle_comments(req, res) {
  handle_http_request(req, res);
}

// Client loads room history via GET ?title=...&op=get_all_comments (Comments.jsx fetch).
http_server.get(["/handle_comments", "/handle_comments/"], route_handle_comments);
http_server.post(["/handle_comments", "/handle_comments/"], route_handle_comments);

function handle_http_request(req, res) {
  var op = req.query.op;
  var room_title = req.query.title;
  var browser_id = req.query.browser_id;

  if (op == "comment_added") {
    try {
      // Handle both cases: req.body might be already parsed (object) or a string
      var comment_json = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
      console.log("Received comment_added request:", {
        room_title: room_title,
        browser_id: browser_id,
        comment: comment_json
      });
      
      if (!room_title) {
        console.error("Error: room_title is undefined");
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.write(JSON.stringify({ error: 'Room title is required' }));
        res.end();
        return;
      }
      
      comment_json._id = uuidv1();
      comment_json.time = new Date().toUTCString();
      comment_json.user_ip = rAddr_to_ip(req.connection.remoteAddress);
      // comment_json.browser_id = browser_id;
      //
      fb_dbo.collection("comments").updateOne(
        { room_title: room_title },
        {
          $push: { comments_ar: comment_json },
        },
        function (err, result) {
          if (err) {
            console.error("Database error:", err);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.write(JSON.stringify({ error: 'Database error: ' + err.message }));
            res.end();
            return;
          }
          
          broadcast(room_title, browser_id, {
            op: op,
            browser_id: browser_id,
            comment: comment_json,
          });
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.write(JSON.stringify(comment_json));
          res.end();
        }
      );
      return;
    } catch (err) {
      console.error("Error processing comment_added:", err);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.write(JSON.stringify({ error: 'Server error: ' + err.message }));
      res.end();
      return;
    }
  } else if (op == "get_all_comments") {
    handle_first_http_request(req);
    broadcast(room_title, browser_id, {
      op: "client_joined",
      browser_id: browser_id,
      name: req.query.name,
    });

    var participants = {};
    var room_browser_ids = browsers_ids_by_title[room_title] || {};
    for (var _browser_id in room_browser_ids) {
      if (_browser_id == browser_id) continue;
      var all_participant = all_participants[_browser_id];
      if (all_participant == undefined) continue;
      participants[_browser_id] = {}; // ip: req.ip
      var participant = participants[_browser_id];
      participant.name = all_participant.name;
      participant.entered_message = all_participant.entered_message;
    }

    fb_dbo.collection("comments").findOne(
      { room_title: room_title },
      function (err, result) {
        if (result == null) {
          var empty_comments_ar = [];
          fb_dbo.collection("comments").insert(
            {
              "room_title": room_title,
              "comments_ar": empty_comments_ar,
            },
            function (err, result) {
              res.write(
                JSON.stringify({
                  comments: empty_comments_ar,
                  participants: this.participants,
                })
              );
              res.end();
            }
          );
        } else {
          res.write(
            JSON.stringify({
              comments: result.comments_ar,
              participants: this.participants,
            })
          );
          res.end();
        }
      }.bind({ participants: participants })
    );
    return;
  } else if (op == "comment_deleted") {
    var comment_id = req.body;
    fb_dbo.collection("comments").updateOne(
      { room_title: room_title },
      {
        $pull: { comments_ar: { _id: comment_id } },
      },
      function (err, result) {
        res.end();
        broadcast(room_title, browser_id, {
          op: "comment_deleted",
          _id: comment_id,
        });
      }
    );
    return;
  } else if (op == "comment_updated") {
    // Handle both cases: req.body might be already parsed (object) or a string
    var updated_comment = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;

    fb_dbo.collection("comments").updateOne(
      { room_title: room_title, "comments_ar._id": updated_comment._id },
      {
        $set: { "comments_ar.$.message": updated_comment.message },
      },
      function (err, result) {
        //res.write(JSON.stringify(updated_comment));
        res.end();
        broadcast(room_title, browser_id, {
          op: "comment_updated",
          browser_id: browser_id,
          comment: updated_comment,
        });
      }
    );
    return;
  } else if (op == "get_verses") {
    // Handle both cases: req.body might be already parsed (object) or a string
    var verses_data = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    tnc.handle_get_verses(verses_data, res);
    return;
  } else if (op == "first_request") {
    handle_first_http_request(req);
  } else {
    throw "op (" + op + ") not recognized.";
  }
  //
  res.end();
}

function handle_first_http_request(req) {
  var browser_id = req.query.browser_id;
  var room_title = req.query.title; // req.url == "/Monitor/" ? req.url :
  var client_ip = rAddr_to_ip(req.connection.remoteAddress);
  eventLog.logWsDetail(
    "ws_first_request",
    { room: room_title, browser_id: browser_id },
    client_ip
  );
  wsConsoleLog(
    `got first Http request from room: \`${room_title}\` ${client_ip} browser_id: ${browser_id}`
  );
  if (ws_by_id[browser_id] != undefined) {
    ws_by_id[browser_id].room_title = room_title;
    if (browsers_ids_by_title[room_title] == undefined)
      browsers_ids_by_title[room_title] = {};
    browsers_ids_by_title[room_title][browser_id] = null;
  } else {
    // lilo: Warning..
  }
}

function rAddr_to_ip(ip_long) {
  var ip;
  var ip_res = /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g.exec(ip_long);
  if (ip_res != null) {
    ip = ip_res[0];
  } else {
    ip = "127.0.0.1";
  }
  return ip;
}

function replace_html(req, data, title, description) {
  var html = data.replace(/\$OG_TITLE/g, title);
  html = html.replace(/\$OG_DESCRIPTION/g, description);
  html = html.replace(/\$OG_IMAGE/g, "/images/WC_Logo-400x400.png");
  html = html.replace(/\$LOCALHOST/g, req.headers.host);
  // Replace favicon.ico references with WC_Logo.png (handles both single and double quotes)
  html = html.replace(/href=["'][^"']*favicon\.ico["']/g, 'href="/images/WC_Logo.png"');
  return html;
}

module.exports = {
  http_server,
  attachWebSockets,
  replace_html,
};
