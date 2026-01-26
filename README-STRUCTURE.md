# Project Structure

This project has been restructured into a modern frontend/backend architecture.

## Directory Structure

```
react-comments-master-new/
├── backend/                 # Backend Node.js server
│   ├── app.js              # Main server file
│   ├── tnc.js              # TNC (Bible search) module
│   ├── mongo_utils.js      # MongoDB utilities
│   ├── package.json        # Backend dependencies
│   ├── public/             # Backend public assets
│   │   ├── csm/           # CMS-related files
│   │   ├── DATA/          # Data files
│   │   └── frequency-test/ # Frequency test files
│   └── templates/          # Template files
│       └── pages/         # Page templates
│
├── frontend/                # Frontend React application
│   ├── src/                # React source code
│   │   ├── components/    # React components
│   │   │   ├── Comment.js
│   │   │   ├── CommentForm.js
│   │   │   ├── CommentList.js
│   │   │   ├── CommentsApp.js
│   │   │   ├── MonitorApp.js
│   │   │   ├── TNCSearchApp.js
│   │   │   └── ...        # Other components
│   │   ├── index.js       # Entry point
│   │   └── ...            # Other source files
│   ├── public/            # Public assets (audio, images, etc.)
│   ├── build/             # Production build (generated)
│   └── package.json       # Frontend dependencies
│
├── MM/                     # Media files directory (configurable)
├── api/                    # Legacy PHP API (if needed)
├── public/                 # Root public directory
├── readme_images/          # README documentation images
├── .env                    # Environment variables (create from template)
├── ecosystem.config.js     # PM2 configuration
└── package.json            # Root workspace configuration
```

## Setup Instructions

### 1. Install Dependencies

```bash
# Install all dependencies (root, backend, and frontend)
npm run install:all

# Or install separately:
npm install                    # Root dependencies
cd backend && npm install      # Backend dependencies
cd ../frontend && npm install  # Frontend dependencies
```

### 2. Environment Configuration

Create a `.env` file in the project root and configure:

```bash
# Create .env file (if .env.example exists, copy it)
# cp .env.example .env
# Otherwise, create .env manually
```

Edit `.env` with your configuration:
- `PORT=8089` - Backend HTTP server port (default: 8089)
- `WS_PORT=3030` - WebSocket server port (default: 3030, internal only in production)
- `MEDIA_DIR=./MM` - Media files directory (can be absolute path)
- `DB_MONGO_AUTH=` - MongoDB authentication string
- `DB_MONGO_LOCAL_PORT=27017` - MongoDB local port (default: 27017)
- `SESSION_SECRET=` - Session secret key (required in production)
- `ADMIN_GMAIL=` - Admin Gmail for email notifications
- `ADMIN_GMAIL_PWD=` - Admin Gmail password
- `NODE_ENV=development` - (Optional) Environment mode: `development` or `production`
  - For development: Usually left unset or set to `development`
  - For production: Set to `production` (PM2 already sets this in `ecosystem.config.js`)
  - Controls whether backend serves from `frontend/build` (production) or `frontend/src` (development)

**Frontend Environment Variables** (set during build or in `.env`):
- `REACT_APP_WS_PORT=3030` - WebSocket port for development (default: 3030, only used on localhost)
- `REACT_APP_WS_PATH=/ws` - WebSocket path prefix for production (default: `/ws`, used when not on localhost)
- `REACT_APP_API_PORT=8089` - API port override (optional, defaults based on hostname)

### 3. Development

#### Run Backend Only
```bash
npm run start:backend
# or
cd backend && npm start
```

#### Run Frontend Only (Development Server)
```bash
npm run start:frontend
# or
cd frontend && npm start
```

#### Run Both (Development)
```bash
npm run start:dev
```

### 4. Production Build

#### Build Frontend
```bash
npm run build
# or
cd frontend && npm run build
```

This creates a `frontend/build` directory that the backend will serve in production.

#### Run Backend in Production
```bash
cd backend && npm start
```

The backend automatically detects `NODE_ENV=production` and serves files from `frontend/build` instead of `frontend/src`.

### 5. PM2 Deployment

```bash
# Start with PM2
npm run server:pm2

# Stop
npm run server:pm2:stop

# Restart
npm run server:pm2:restart

# View logs
npm run server:pm2:logs
```

## Path Configuration

### Media Directory

The media directory (`MM/`) is located at the project root by default. To change it:

1. Set `MEDIA_DIR` environment variable to an absolute path:
   ```bash
   MEDIA_DIR=/var/www/media
   ```

2. Or update `.env` file:
   ```
   MEDIA_DIR=/mnt/shared-storage/media
   ```

### Frontend Build

- **Development**: Backend serves from `frontend/src/`
- **Production**: Backend serves from `frontend/build/` (after running `npm run build`)

## Architecture Notes

- **Backend** (`backend/`): Express.js server with WebSocket support
- **Frontend** (`frontend/`): React application using Create React App
- **Media Files**: Configurable location via `MEDIA_DIR` environment variable
- **Ports**: Backend runs on non-privileged ports (default: 8089 for HTTP, 3030 for WebSocket) for Nginx reverse proxy

## Production WebSocket Configuration

In production, WebSocket connections should be routed through Nginx on port 443 (HTTPS) rather than directly exposing port 3030. This provides:
- Single domain with TLS termination
- Simplified firewall rules (only 80/443 exposed)
- Standard deployment model

### Client Behavior

- **Development** (localhost): Connects directly to `ws://localhost:3030/<path>`
- **Production**: Connects to `wss://yourdomain.com/ws/<path>` (no port, path-based routing)

### Nginx Configuration

Add the following to your Nginx configuration to proxy WebSocket traffic:

```nginx
location /ws/ {
  proxy_pass http://127.0.0.1:3030;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_set_header Host $host;
  proxy_set_header X-Forwarded-Proto $scheme;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
}
```

This configuration:
- Proxies `/ws/*` requests to `http://127.0.0.1:3030/*`
- Handles WebSocket upgrade headers correctly
- Preserves client information in headers

**Note**: The WebSocket path prefix (`/ws`) can be customized via the `REACT_APP_WS_PATH` environment variable during frontend build, but must match your Nginx configuration.

## Migration from Old Structure

The old structure had everything in the root directory. The new structure:
- Moves `app.js`, `tnc.js`, `mongo_utils.js` → `backend/`
- Moves `src/`, `public/` → `frontend/`
- Keeps `MM/` at root (configurable)
- Updates all path references in backend code
