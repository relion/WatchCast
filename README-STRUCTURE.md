# Project Structure

This project has been restructured into a modern frontend/backend architecture.

## Directory Structure

```
react-comments-master-new/
├── backend/                 # Backend Node.js server
│   ├── app.js              # Main server file
│   ├── tnc.js              # TNC (Bible search) module
│   ├── mongo_utils.js      # MongoDB utilities
│   └── package.json        # Backend dependencies
│
├── frontend/                # Frontend React application
│   ├── src/                # React source code
│   ├── public/            # Public assets
│   └── package.json       # Frontend dependencies
│
├── MM/                     # Media files directory (configurable)
├── api/                    # Legacy PHP API (if needed)
├── .env.example           # Environment variables template
├── ecosystem.config.js    # PM2 configuration
└── package.json           # Root workspace configuration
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

Copy `.env.example` to `.env` in the project root and configure:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:
- `PORT=3000` - Backend HTTP server port
- `WS_PORT=3030` - WebSocket server port
- `MEDIA_DIR=./MM` - Media files directory (can be absolute path)
- `DB_MONGO_AUTH=` - MongoDB authentication string
- `SESSION_SECRET=` - Session secret key
- Other variables as needed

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
- **Ports**: Backend runs on non-privileged ports (3000, 3030) for Nginx reverse proxy

## Migration from Old Structure

The old structure had everything in the root directory. The new structure:
- Moves `app.js`, `tnc.js`, `mongo_utils.js` → `backend/`
- Moves `src/`, `public/` → `frontend/`
- Keeps `MM/` at root (configurable)
- Updates all path references in backend code
