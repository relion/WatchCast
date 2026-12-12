import express, { type Express, type Request, type Response } from "express";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer, createLogger } from "vite";
import type { Server } from "http";
import viteConfig from "../vite.config";
import { replaceHtml, spaOgTitle } from "../shared/ogHtml";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const viteLogger = createLogger();

export function log(message: string, source = "express") {
  const t = new Date().toLocaleString("en-US", {
    timeZone: "Asia/Jerusalem",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(`${t} [${source}] ${message}`);
}

/** First non-loopback IPv4 (for LAN URLs on phone/tablet same Wi‑Fi). */
export function getLanIpv4(): string | undefined {
  const nets = os.networkInterfaces();
  for (const ifaces of Object.values(nets)) {
    if (!ifaces) continue;
    for (const addr of ifaces) {
      const isIpv4 =
        addr.family === "IPv4" || String(addr.family) === "4";
      if (isIpv4 && !addr.internal) {
        return addr.address;
      }
    }
  }
  return undefined;
}

const SPA_PREFIX = /^\/(comments|monitor|tnc|cms)(\/|$)/i;

function shouldServeSpa(url: string): boolean {
  return SPA_PREFIX.test(url.split("?")[0] ?? "");
}

function applySpaOg(template: string, req: Request): string {
  const pathname = req.path || "/";
  const title = spaOgTitle(pathname, req.query);
  const description = "Click here to Enter the Chat Room";
  return replaceHtml(req, template, title, description);
}

export async function setupVite(app: Express, httpServer: Server) {
  const vite = await createViteServer({
    ...viteConfig,
    configFile: false,
    server: {
      middlewareMode: true,
      hmr: { server: httpServer },
    },
    appType: "custom",
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      },
    },
  });

  app.use(vite.middlewares);

  app.use("*", async (req: Request, res: Response, next) => {
    const url = req.originalUrl;
    if (!shouldServeSpa(url)) {
      return next();
    }

    try {
      const templatePath = path.resolve(__dirname, "..", "client", "index.html");
      let template = await fs.promises.readFile(templatePath, "utf-8");
      template = applySpaOg(template, req);
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e as Error);
      next(e);
    }
  });
}

export async function serveStatic(app: Express) {
  const distPath = path.resolve(__dirname, "..", "dist", "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Build directory not found: ${distPath}. Run npm run build first.`,
    );
  }

  app.use(express.static(distPath, { index: false }));

  const indexPath = path.join(distPath, "index.html");

  app.use("*", (req: Request, res: Response, next) => {
    if (!shouldServeSpa(req.originalUrl)) {
      return next();
    }
    fs.promises
      .readFile(indexPath, "utf-8")
      .then((template) => {
        const html = applySpaOg(template, req);
        res
          .status(200)
          .set({
            "Content-Type": "text/html",
            "Cache-Control": "private, no-cache, no-store, must-revalidate",
          })
          .end(html);
      })
      .catch(next);
  });
}