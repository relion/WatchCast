# CLAUDE.md — WatchCast

Real-time comments/chat: Vite + React 18 client, Express + WebSocket + MongoDB server.

## Commands

```bash
npm install --legacy-peer-deps
npm run dev          # development: Vite HMR on PORT (default 8089)
npm run build        # dist/public + dist/index.js
npm start            # production
npm run check        # tsc
npm run server:pm2   # after build
```

## Layout

- `client/` — SPA (`/comments`, `/monitor`, `/tnc`)
- `server/` — `index.ts`, `vite.ts`, `watchcastApp.cjs`, `home-page.html`, `public/` (cms, DATA)
- `shared/` — shared TS utilities

Home `/` is static `server/home-page.html` (not React).

## Dev

Use **`npm run dev`** (Vite HMR + Express on one port).

Comments: `http://localhost:8089/comments?title=test_room`

CMS (React SPA): `http://localhost:8089/cms/{slug}?edit=1` — one `server/public/DATA/CMStudio/{pageId}.json` per page; URL slug usually matches the JSON basename (aliases in `shared/cmsPageRegistry.json`, server helpers in `shared/cmsPages.cjs`). Unknown slugs → 404.

## Production

`npm run build` then `npm start` or PM2. Server loads `server/watchcastApp.cjs` from project root at runtime.

VPS from scratch, PM2, `git pull` updates, Nginx + WebSocket: **`DEPLOY-VPS.md`**.