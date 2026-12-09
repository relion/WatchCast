import "dotenv/config";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setupVite, serveStatic, log, getLanIpv4 } from "./vite.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const eventLog = require(path.join(process.cwd(), "server", "eventLog.cjs")) as {
  logServerEvent: (type: string, meta?: Record<string, unknown>) => void;
};
const watchcastPath = path.join(process.cwd(), "server", "watchcastApp.cjs");
const { http_server, attachWebSockets } = require(watchcastPath) as {
  http_server: import("express").Express;
  attachWebSockets: (server: import("http").Server) => unknown;
};

const port = Number(process.env.PORT) || 8089;
http_server.set("port", port);

const server = createServer(http_server);

const isDev = process.env.NODE_ENV === "development";

(async () => {
  const serveMode = isDev ? "vite" : "static";

  // Register /ws upgrades before Vite HMR attaches its own upgrade listener.
  attachWebSockets(server);

  if (isDev) {
    await setupVite(http_server, server);
    log("Vite dev server integrated (HMR enabled)");
  } else {
    await serveStatic(http_server);
    log("Serving static client from dist/public");
  }

  server.listen(port, () => {
    eventLog.logServerEvent("server_ready", {
      port,
      mode: serveMode,
    });
    log(`WatchCast serving on http://localhost:${port}`);
    const lan = getLanIpv4();
    if (lan) {
      log(`LAN access: http://${lan}:${port}`);
    }
    if (isDev) {
      log(
        `Try comments: http://localhost:${port}/comments?title=test_room`,
      );
    }
    // PM2 ecosystem.config.cjs sets wait_ready: true
    if (typeof process.send === "function") {
      process.send("ready");
    }
  });
})();