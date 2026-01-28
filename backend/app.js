// Load environment variables from project root .env file
const envPath = require("path").join(__dirname, "..", ".env");
const envResult = require("dotenv").config({ path: envPath });
if (envResult.error) {
  console.warn(`⚠ Warning: Could not load .env file from ${envPath}:`, envResult.error.message);
} else if (envResult.parsed) {
  const loadedVars = Object.keys(envResult.parsed).length;
  console.log(`✓ Loaded ${loadedVars} variable(s) from .env file`);
}
var os = require("os");
console.log(`WatchCast Server has Started on ${os.hostname()} ...`);
const fs = require("fs");
const path = require("path");
const dns = require("dns");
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
        console.log(
          "Failed to send mail: from: " + from + " to: " + to + " " + error
        );
      } else {
        console.log("Email sent. " + info.response);
      }
    }
  );
}

// Email notification on server start (optional, controlled by environment)
if (process.env.SEND_STARTUP_EMAIL === "true") {
  dns.lookup(os.hostname(), function (err, local_host_ip, fam) {
    if (!err) {
      sendmail(
        "WatchCast Sever <watchcast.project@gmail.com>",
        "Aryeh Tuchfeld <faithbit@gmail.com>",
        "WatchCast Server has Started",
        "Server at IP: " + local_host_ip + " hostname: " + os.hostname()
      );
    }
  });
}

var tnc = require("./tnc.js");

const faithbit_db_name = "faithbit";
var fb_dbo;
MongoClient.connect(
  mongo_url,
  { useUnifiedTopology: true },
  function (err, db) {
    if (err) throw "Failed to connect to mongoDB: " + err;
    tnc.set_books_dbo(db.db("Books"));
    fb_dbo = db.db(faithbit_db_name);
    console.log(
      `MongoDB is connected on: ` + mongo_url.replace(/(?<=:)[^:]+(?=@)/, "xx") // hide the password
    );
  }
);

const url = require("url");
const express = require("express");
const http_server = express();
// Use environment variable PORT with safe default 8089 for non-privileged port (matches frontend expectation)
const port = process.env.PORT || 8089;
if (process.env.PORT) {
  console.log(`PORT from environment (.env file): ${process.env.PORT}`);
} else {
  console.log(`PORT not set in environment, using default: ${port}`);
}
http_server.set("port", port);

// Log all requests for debugging (especially Facebook crawler)
http_server.use((req, res, next) => {
  const userAgent = req.headers['user-agent'] || '';
  const ip = req.connection.remoteAddress || req.ip || 'unknown';
  
  // Log Facebook crawler requests
  if (userAgent.includes('facebookexternalhit') || userAgent.includes('Facebot')) {
    console.log('=== Facebook crawler detected ===');
    console.log('User-Agent:', userAgent);
    console.log('URL:', req.url);
    console.log('IP:', ip);
    console.log('Headers:', JSON.stringify(req.headers, null, 2));
    console.log('================================');
  }
  
  // Log all requests to /csm/ path for debugging
  if (req.url.includes('/csm/')) {
    console.log('Request to /csm/ - User-Agent:', userAgent.substring(0, 100), 'IP:', ip);
  }
  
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

// Frontend directory configuration
const buildDir = path.join(__dirname, "..", "frontend", "build");
const srcDir = path.join(__dirname, "..", "frontend", "src");
const frontendStaticDir = (process.env.NODE_ENV === "production" || fs.existsSync(buildDir))
  ? buildDir
  : srcDir;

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
    console.log(`Rooms Status Changed: ${current_rooms_status}`);
    broadcast("/Monitor/", null, {
      op: "rooms_status_changed",
      rooms_status: current_rooms_status,
    });
  }

  setTimeout(check_rooms_status, 2000);
}
setTimeout(check_rooms_status, 2000);

const http = require("http");

// HTTP server only - HTTPS will be terminated by Nginx reverse proxy
const server = http
  .createServer(http_server)
  .listen(http_server.get("port"), () => {
    console.log(
      `HTTP Server is running at: http://localhost:${http_server.get("port")}/`
    );
  });

// WebSocket server attached to HTTP server (same port, path-based routing)
// Note: We don't use the 'path' option because it only matches exact paths
// Instead, we accept all WebSocket connections and filter by path in the handler
const wss = new WebSocket.Server({ 
  server: server,
  verifyClient: (info) => {
    // Only accept WebSocket connections that start with /ws
    return info.req.url && info.req.url.startsWith(ws_path);
  },
  pingInterval: 25000,  // Send ping every 25 seconds to keep connection alive (prevents proxy timeouts)
  pingTimeout: 60000    // Wait 60 seconds for pong response before closing
});
console.log(`WebSocket Server is attached to HTTP server, accepting connections on path: ${ws_path}/* (port ${http_server.get("port")})`);

wss.on("error", (error) => {
  console.log("WebSocket.Server Error.");
});

wss.on("connection", function connection(ws, req) {
  // Strip the /ws path prefix from req.url to get the actual app path
  // e.g., "/ws/Comments/" becomes "/Comments/"
  var app_name = req.url.startsWith(ws_path) ? req.url.substring(ws_path.length) : req.url;
  var app_ip = rAddr_to_ip(ws._socket.remoteAddress);
  console.log(`got WS connection from: ${app_ip} ${app_name} (original URL: ${req.url})`);
  var browser_id = uuidv1();
  ws.browser_id = browser_id;
  var ws_connected_json_data = {
    op: "ws_connected",
    browser_id: browser_id,
  };
  ws.send(JSON.stringify(ws_connected_json_data));
  ws_by_id[browser_id] = ws;
  all_participants[browser_id] = {
    ip: rAddr_to_ip(ws._socket.remoteAddress),
  };

  if (app_name == "/Monitor/") {
    ws_by_id[browser_id].room_title = app_name;
    browsers_ids_by_title[app_name][browser_id] = ws;
    var fname = path.join(__dirname, "..", "frontend", "src", "aryeh_ip.txt");
    //console.log("Writing to: " + fname);
    fs.writeFileSync(fname, app_ip);
  }

  ws.on("message", function (msg) {
    var json = JSON.parse(msg);
    //
    var sender_name = undefined;
    var p = all_participants[ws.browser_id];
    if (p != undefined) {
      sender_name = p.name;
    }
    console.log(
      `got msg from browser_id: ${ws.browser_id} room: \`${ws.room_title}\` op: \`${json.op}\` name: \`${sender_name}\` json.room_title: \`${json.room_title || 'undefined'}\``
    );
    //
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
    console.log(
      "Client disconnected from room: `" +
        ws.room_title +
        "` browser_id: " +
        ws.browser_id +
        (name != undefined ? " name: `" + name + "`" : "")
    );
    delete ws_by_id[browser_id];
    delete all_participants[browser_id];
    if (browsers_ids_by_title["/Monitor/"][browser_id] != undefined)
      delete browsers_ids_by_title["/Monitor/"][browser_id];
    broadcast(ws.room_title, browser_id, {
      op: "client_left",
      browser_id: browser_id,
    });
  });
});

function broadcast(room_title, by_browser_id, data) {
  var bids = browsers_ids_by_title[room_title];
  if (bids == undefined) {
    console.log(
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
  var n_other_peers = Object.keys(bids).length - 1;
  console.log(
    `Broadcasting msg: \`${data.op}\` to room: \`${room_title}\` with ${
      n_other_peers < 1 ? "no" : n_other_peers
    }${n_other_peers == -1 ? "" : " other"} peer${
      n_other_peers == 1 ? "" : "s"
    }`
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

http_server.get("*", function (req, res, next) {
  // if (/(?<![0-9])(84\.228\.233\.54)$/i.test(req.ip)) {
  //   console.log("Hi, it's me..." + req.ip);
  // }

  if (/(?<![0-9])(180\.123\.81\.87)$/i.test(req.ip)) {
    res.body = "Please don't bother my site. Thanks.";
    res.send();
    res.end();
    console.log("Rejected: " + req.ip);
    return;
  }
  var rel_url = req.params[0] || req.url;

  // Skip static asset paths - let static middleware handle them
  if (/^\/(static|audio|images|manifest\.json|favicon\.ico|csm|DATA|frequency-test|MM)/.test(rel_url)) {
    next();
    return;
  }

  if (/^\/\.well-known\//.test(rel_url)) {
    next();
    return;
  }

  // Check if file exists in frontend directory
  var url_file_path = path.join(
    frontendStaticDir,
    rel_url.replace(/\/$/, "").replace(/\//g, path.sep)
  );
  var is_file = false;
  try {
    var stats = fs.lstatSync(url_file_path);
    is_file = stats.isFile();
  } catch (ex) {}

  if (rel_url == "/handle_comments/") {
    handle_http_request(req, res);
  } else if (/^\/(tnc|comments|monitor)[\/]?$/i.test(rel_url)) {
    // Prefer built HTML if build directory exists, otherwise use src
    // Check for build/comments/index.html first, then build/index.html, then src/comments/index.html
    const buildCommentsHtmlPath = path.join(buildDir, "comments", "index.html");
    const buildRootHtmlPath = path.join(buildDir, "index.html");
    const srcHtmlPath = path.join(srcDir, "comments", "index.html");
    
    // Check if we're trying to use a built HTML but build doesn't exist
    if (fs.existsSync(srcHtmlPath) && !fs.existsSync(buildDir)) {
      // In development without build, suggest using React dev server
      const devMessage = `
        <!DOCTYPE html>
        <html>
        <head><title>Development Mode - React Dev Server Required</title></head>
        <body style="font-family: Arial; padding: 40px; max-width: 800px; margin: 0 auto;">
          <h1>Development Mode</h1>
          <p>The frontend needs to be built or run via the React development server.</p>
          <h2>Option 1: Run React Dev Server (Recommended for Development)</h2>
          <p>In a separate terminal, run:</p>
          <pre style="background: #f5f5f5; padding: 15px; border-radius: 5px;">cd frontend
npm start</pre>
          <p>Then access the app at: <a href="http://localhost:3000/comments?title=${req.query.title || 'public_room'}&from=homepage">http://localhost:3000/comments?title=${req.query.title || 'public_room'}&from=homepage</a></p>
          <h2>Option 2: Build Frontend for Production</h2>
          <p>Run:</p>
          <pre style="background: #f5f5f5; padding: 15px; border-radius: 5px;">cd frontend
npm run build</pre>
          <p><strong>Note:</strong> The build may fail due to outdated dependencies. Consider updating react-scripts.</p>
        </body>
        </html>
      `;
      res.send(devMessage);
      res.end();
      return;
    }
    
    // Prefer build/comments/index.html, then build/index.html, then src/comments/index.html
    let filePath;
    if (fs.existsSync(buildCommentsHtmlPath)) {
      filePath = buildCommentsHtmlPath;
    } else if (fs.existsSync(buildRootHtmlPath)) {
      filePath = buildRootHtmlPath;
    } else {
      filePath = srcHtmlPath;
    }
    var html = fs.readFileSync(filePath, "utf8");

    var html = replace_html(
      req,
      html,
      (/^\/comments/i.test(rel_url)
        ? (req.query.title ? req.query.title.replace(/_/g, " ") : "Comments")
        : /^\/monitor/i.test(rel_url)
        ? "Monitor"
        : /^\/tnc/i.test(rel_url)
        ? "Bible English Search"
        : "undefined") + " | Watchcast",
      "Click here to Enter the Chat Room"
    );

    res.header("Cache-Control", "private, no-cache, no-store, must-revalidate");
    res.header("Expires", "-1");
    res.header("Pragma", "no-cache");
    res.send(html);
    res.end();
    return;
  } else if (/127\.0\.0\.1$/i.test(req.ip) && rel_url == "/whm-server-status") {
    // lilo: what's that?
    // console.log(`ignoring request. path: ${rel_url} from: ${req.ip}`);
    next();
    return;
  } else if (rel_url == "/" || !is_file) {
    // For root path, serve React app (DefaultPage component)
    // For other unknown paths, serve default page template
    if (rel_url == "/") {
      // Serve React app - prefer build/index.html, then public/index.html
      const buildIndexPath = path.join(buildDir, "index.html");
      const publicIndexPath = path.join(__dirname, "..", "frontend", "public", "index.html");
      
      let html;
      if (fs.existsSync(buildIndexPath)) {
        html = fs.readFileSync(buildIndexPath, "utf8");
        // Replace template variables in React app's index.html
        html = replace_html(
          req,
          html,
          "WatchCast",
          "This site is meant to serve discussions and real-time chat rooms"
        );
      } else if (fs.existsSync(publicIndexPath)) {
        html = fs.readFileSync(publicIndexPath, "utf8");
        // Replace template variables in React app's index.html
        html = replace_html(
          req,
          html,
          "WatchCast",
          "This site is meant to serve discussions and real-time chat rooms"
        );
      } else {
        // Fallback to template if React app not available
        html = fs.readFileSync(
          path.join(templatesDir, "pages", "home-page.html"),
          "utf8"
        );
        html = replace_html(
          req,
          html,
          "WatchCast",
          "This site is meant to serve discussions..."
        );
        html = html.replace(
          /\$DATE/g,
          dateFormat(new Date().toUTCString(), "dd-mmm-yyyy")
        );
      }
      res.send(html);
      res.end();
    } else {
      // Unknown paths - return 404 instead of trying to serve non-existent template
      // This path should rarely be reached as most requests should be handled by
      // static middleware or other route handlers above
      console.log(`404: Unknown non-file path requested: ${rel_url}`);
      res.status(404).send('Page not found');
      res.end();
      return;
    }

    var ip = rAddr_to_ip(req.connection.remoteAddress);

    dns.reverse(ip, (err, hostnames) => {
      var hostnames_str = "";
      if (!err && hostnames && hostnames.length > 0) {
        // dns.reverse returns an array, take the first hostname
        hostnames_str = " hostname: " + hostnames[0];
      }
      console.log(
        `default request. path: ${rel_url} from: ${ip}` + hostnames_str
      );
    });
  } else {
    next();
  }
});

// Serve static files from the determined directory
http_server.use(express.static(frontendStaticDir));
console.log(`Frontend static files served from: ${frontendStaticDir}`);

// Serve backend public assets (csm, DATA, frequency-test)
const backendPublicDir = path.join(__dirname, "public");
if (fs.existsSync(backendPublicDir)) {
  http_server.use(express.static(backendPublicDir));
  console.log(`Backend public files served from: ${backendPublicDir}`);
}

// Serve audio and images from frontend/public (if not in build)
const frontendPublicDir = path.join(__dirname, "..", "frontend", "public");
if (fs.existsSync(frontendPublicDir)) {
  http_server.use("/audio", express.static(path.join(frontendPublicDir, "audio")));
  http_server.use("/images", express.static(path.join(frontendPublicDir, "images")));
  console.log(`Frontend public assets served from: ${frontendPublicDir}`);
}

// Media directory configurable via MEDIA_DIR environment variable
// Defaults to ../MM (project root) if not specified, allowing future relocation to external storage
// Use path.resolve() to ensure absolute path (required on Windows)
// If MEDIA_DIR is set, resolve it relative to project root (one level up from backend/)
// Go up one level from backend/ to project root, then into MM/
const projectRoot = path.resolve(__dirname, "..");
const media_dir = process.env.MEDIA_DIR 
  ? path.resolve(projectRoot, process.env.MEDIA_DIR)
  : path.resolve(path.normalize(path.join(__dirname, "..", "MM")));
if (fs.existsSync(media_dir)) {
  http_server.use("/MM", express.static(media_dir));
  console.log(`Media directory configured at: ${media_dir}`);
} else {
  console.error(`Media directory not found at: ${media_dir}`);
}

// If build directory exists, also serve static assets from it (for /static/js/, /static/css/, etc.)
if (fs.existsSync(buildDir)) {
  http_server.use("/static", express.static(path.join(buildDir, "static")));
  console.log(`Build static assets served from: ${path.join(buildDir, "static")}`);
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

http_server.post("/handle_comments", (req, res) => {
  handle_http_request(req, res);
});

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
    for (var _browser_id in browsers_ids_by_title[room_title]) {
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
  console.log(
    `got first Http request from room: \`${room_title}\` ${rAddr_to_ip(
      req.connection.remoteAddress
    )} browser_id: ${browser_id}`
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
