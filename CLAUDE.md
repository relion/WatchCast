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
- `legacy/` — archived CRA `frontend/` and pre-Vite `backend/` (not used by `npm run dev`)

Home `/` is static `server/home-page.html` (not React).

## Dev

Use **`npm run dev`** only — do not rely on `legacy/backend/app.js` + `frontend/build` (no HMR).

Comments: `http://localhost:8089/comments?title=test_room`

CMS (React SPA): `http://localhost:8089/cms/Aryeh_FL_Songs?edit=1` — page map in `client/src/cms/config.js`

## Production

`npm run build` then `npm start` or PM2. Server loads `server/watchcastApp.cjs` from project root at runtime.

VPS from scratch, PM2, `git pull` updates, Nginx + WebSocket: **`DEPLOY-VPS.md`**.