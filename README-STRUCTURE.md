# Project Structure (FaithBit-style stack)

```
watchcast/
├── client/                 # Vite + React 18 SPA (/comments, /monitor, /tnc)
├── server/                 # Express + WebSocket + static CMS/DATA
│   ├── index.ts            # Entry (dev: Vite middleware; prod: dist/public)
│   ├── vite.ts             # HMR + static serving
│   ├── watchcastApp.cjs    # API, WS, Mongo, legacy routes (CommonJS)
│   ├── home-page.html      # Static bilingual homepage at /
│   └── public/             # cms, DATA, etc.
├── shared/                 # Shared TS (e.g. OG HTML helpers)
├── dist/                   # Production build output (gitignored)
│   ├── index.js            # Bundled server
│   └── public/             # Vite client build
├── MM/                     # Media files (MEDIA_DIR)
├── legacy/                 # Archived frontend/ + backend/ (reference only)
│   ├── frontend/           # Old CRA client
│   └── backend/            # Old standalone Express app + public/ (duplicate of server/)
└── package.json            # npm run dev | build | start
```

## Development

```bash
npm install --legacy-peer-deps
npm run dev
```

- One process on `PORT` (default **8089**)
- **HMR**: edit files under `client/src` — browser updates without `npm run build`
- Homepage `/` is static HTML (`server/home-page.html`)

## Production

```bash
npm run build
npm start
```

PM2: `npm run server:pm2` (runs `dist/index.js`; requires `npm run build` first).

## Environment

Same `.env` at project root as before (`PORT`, `WS_PATH`, `MEDIA_DIR`, Mongo, `SESSION_SECRET`, etc.).