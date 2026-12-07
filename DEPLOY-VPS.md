# WatchCast — VPS

תיקייה: `~/apps/WatchCast`  
PM2: **`WatchCast`** → `dist/index.js` (אחרי `npm run build`)

---

## התקנה ראשונה

```bash
cd ~/apps
git clone -b main https://github.com/relion/WatchCast.git WatchCast
cd WatchCast
```

**חשוב:** הענף הפעיל ב־GitHub הוא **`main`**. אם בתיקייה אתה על `master` ב־`8b4c027` ומעלה — `git pull` לא יביא עדכונים. פעם אחת:

```bash
git fetch origin && git checkout -B main origin/main
```

---

```bash
cd ~/apps/WatchCast

npm install --legacy-peer-deps
cp .env.example .env    # ערוך PORT, Mongo, SESSION_SECRET וכו'
npm run build

mkdir -p logs
pm2 delete WatchCast 2>/dev/null || true   # אם כבר קיים תהליך ישן באותו שם
npm run server:pm2
pm2 save
pm2 startup             # פעם אחת — הרץ את הפקודה ש-PM2 מדפיס
```

ודא ש־MongoDB רץ והאתר מאחורי Nginx (אם יש) מפנה ל־`PORT` מ־`.env` ותומך ב־WebSocket על `/ws`.

דוגמה ל־Nginx (בלי זה חיבור WS עלול להינתק אחרי ~60 שניות):

```nginx
location /ws/ {
    proxy_pass http://127.0.0.1:PORT;   # PORT מ-.env
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;
}

location / {
    proxy_pass http://127.0.0.1:PORT;
    proxy_set_header Host $host;
}
```

---

## עדכון שוטף

```bash
cd ~/apps/WatchCast
git pull origin main
# npm install --legacy-peer-deps   # רק אם השתנה package.json / lock
npm run build
pm2 restart WatchCast
```

---

## שימושי

```bash
pm2 logs WatchCast --lines 80
pm2 status
npm run server:pm2:stop
curl -sI "http://127.0.0.1:$PORT/"    # PORT מ-.env
```

אם PM2 מציג **`launching`** ו־↺ עולה — בדוק לוגים; אחרי `npm run build` האפליקציה שולחת `ready` ל־PM2 (`wait_ready` ב־`ecosystem.config.cjs`).

**לא בייצור:** `npm run dev` (רק מקומי).