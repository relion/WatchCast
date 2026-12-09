/**
 * PM2 Ecosystem Configuration
 *
 * Usage:
 *   npm run build
 *   npm run server:pm2
 */

module.exports = {
  apps: [
    {
      name: "WatchCast",
      script: "dist/index.js",
      cwd: "./",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        TZ: "Asia/Jerusalem",
      },
      error_file: "./logs/pm2-error.log",
      out_file: "./logs/pm2-out.log",
      log_file: "./logs/pm2-combined.log",
      // Timestamps in stdout come from wcLog (Jerusalem). PM2's time: true uses UTC on many VPS hosts.
      time: false,
      autorestart: true,
      watch: false,
      max_memory_restart: "500M",
      kill_timeout: 5000,
      wait_ready: true,
      listen_timeout: 10000,
    },
  ],
};