# React and Node.js Advanced Comment support - full implementation

This is a simple fully working example, AWS compatible, Websockets based chat application written in Node.js and React.
Comments can be added, removed and edited, all being reflected in real-time in all participant browsers using the same application URL.
Also, the pre-typed text is (optionally) previewed in real-time in all other participants browsers.

### Installation

1. Clone: `git clone https://github.com/relion/WatchCast.git` and `cd WatchCast`
2. Install dependencies: `npm install --legacy-peer-deps`
3. Configure environment: copy `.env.example` to `.env` and set your values
4. Development (single server + Vite HMR): `npm run dev`
5. Open: http://localhost:8089/comments?title=test_room (home: http://localhost:8089/)
6. Production: `npm run build` then `npm start` (or PM2 via `npm run server:pm2`)

**VPS deployment (install, PM2, updates):** see [`DEPLOY-VPS.md`](DEPLOY-VPS.md).

**Note:** Modern layout is `client/` + `server/` + `shared/` (FaithBit-style). Legacy `frontend/` and `backend/` are under `legacy/` if present. See `README-STRUCTURE.md`.

## App snapshots

<img src="readme_images/react_comments_room_snapshot2.png" title="React Comments Room snapshot">

<img src="readme_images/2101061044 WatchCast room todo_list.png" title="WatchCast room todo_list">

## Author

Aryeh Tuchfeld (relion)

based on [QCode.in](https://www.qcode.in/learn-react-by-creating-a-comment-app) tutorial.

## Keywords

chat, comments, solved, working, full-stack, react, node.js, websocket.

### Enabling Browser Notifications

For testing the Notifications on real hostname, you can enable: Insecure origins treated as secure in chrome://flags/
or (when available) simpliy right click here:

<img src="readme_images/enable_notifications_in_chrome.png" title="Enable Notifications in Chrome">

### Configure on AWS WebSocekt

1. The WebSocket Server is set to port: 3030 (you can choose a differnt number).
2. See my video instructions on How to Configure the Node.js with WebSocket on AWS Elastic Beanstalk:

   [![](http://img.youtube.com/vi/E_-mBnRHsYc/0.jpg)](http://www.youtube.com/watch?v=E_-mBnRHsYc "Configuring Node.js Server with WebSocket on AWS Elastic Beanstalk")

## Live Demo

[Click here](http://watchcast.live/comments?title=public_room)
