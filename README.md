# WatchCast

**WatchCast** was built in **2021** with **Node.js**, **React**, and **MongoDB** — real-time discussion and comments for everyone in the same room, over WebSocket. Comments can be added, edited, and removed; changes appear immediately in every browser using the same room URL. Optionally, text being typed is previewed live for other participants.

Repository: [github.com/relion/WatchCast](https://github.com/relion/WatchCast)

The home page (`/`) lists the main apps:

- **Comments** — chat rooms keyed by `?title=…`
- **Bible English Search (TNC)** — Tanach search UI
- **Monitor** — active rooms and participants

### Installation

1. Clone: `git clone https://github.com/relion/WatchCast.git` and `cd WatchCast`
2. Install dependencies: `npm install --legacy-peer-deps`
3. Configure environment: copy `.env.example` to `.env` and set your values (MongoDB, `PORT`, etc.)
4. Development (single server + Vite HMR): `npm run dev`
5. Open: [http://localhost:8089/comments?title=test_room](http://localhost:8089/comments?title=test_room) (home: [http://localhost:8089/](http://localhost:8089/))
6. Production: `npm run build` then `npm start` (or PM2 via `npm run server:pm2`)

**VPS deployment (install, PM2, Nginx, updates):** see [`DEPLOY-VPS.md`](DEPLOY-VPS.md).

**Layout:** `client/` + `server/` + `shared/` (Vite + React 18, Express, WebSocket). Legacy CRA code may live under `legacy/`. Details: [`README-STRUCTURE.md`](README-STRUCTURE.md).

## App snapshots

<img src="readme_images/react_comments_room_snapshot2.png" title="React Comments Room snapshot">

<img src="readme_images/2101061044 WatchCast room todo_list.png" title="WatchCast room todo_list">

## Author

Aryeh Tuchfeld ([relion](https://github.com/relion))

Based on the [QCode.in](https://www.qcode.in/learn-react-by-creating-a-comment-app) comment-app tutorial.

## Keywords

chat, comments, full-stack, react, node.js, mongodb, websocket, watchcast

### Enabling browser notifications

For testing notifications on a non-HTTPS hostname, you can use Chrome’s “Insecure origins treated as secure” flag (`chrome://flags/`), or allow the site when Chrome prompts:

<img src="readme_images/enable_notifications_in_chrome.png" title="Enable Notifications in Chrome">

## Live demo

[faithbit.live — comments test room](https://faithbit.live/comments/?title=test_room)