/**
 * PM2 Ecosystem Configuration
 * 
 * This file configures PM2 process manager for production deployment.
 * 
 * Usage:
 *   pm2 start ecosystem.config.js
 *   pm2 save
 *   pm2 startup
 * 
 * The application will run as a daemon process managed by PM2,
 * with automatic restarts on failure and log management.
 */

module.exports = {
  apps: [
    {
      name: "react-comments-server",
      script: "backend/app.js",
      cwd: "./",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        // Port configuration - use non-privileged port
        PORT: 3000,
        // WebSocket port
        WS_PORT: 3030,
        // Media directory - can be overridden to point to external storage
        // Defaults to ./MM (project root)
        MEDIA_DIR: "./MM",
        // Other environment variables should be set in .env file
        // or via system environment variables
      },
      // Logging configuration
      error_file: "./logs/pm2-error.log",
      out_file: "./logs/pm2-out.log",
      log_file: "./logs/pm2-combined.log",
      time: true,
      // Auto-restart configuration
      autorestart: true,
      watch: false,
      max_memory_restart: "500M",
      // Graceful shutdown
      kill_timeout: 5000,
      wait_ready: true,
      listen_timeout: 10000,
    },
  ],
};
