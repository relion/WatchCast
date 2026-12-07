# WatchCast — VPS

תיקייה: `~/apps/WatchCast`  
PM2: **`WatchCast`** → `dist/index.js` (אחרי `npm run build`)

---

## התקנה ראשונה

```bash
cd ~/apps
git clone https://github.com/relion/WatchCast.git WatchCast
cd WatchCast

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

---

## עדכון שוטף

```bash
cd ~/apps/WatchCast
git pull
# npm install --legacy-peer-deps   # רק אם השתנה package.json / lock
npm run build
pm2 restart WatchCast
```

---

## שימושי

```bash
pm2 logs WatchCast
pm2 status
npm run server:pm2:stop
```

**לא בייצור:** `npm run dev` (רק מקומי).