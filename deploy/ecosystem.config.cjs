// PM2 process file for a VPS (e.g. Hostinger).  Build first: npm ci && npm run build:shared && npm run build -w @webtivora/api
//   pm2 start deploy/ecosystem.config.cjs --env production && pm2 save && pm2 startup
// Secrets live in /etc/webtivora/api.env (chmod 600), loaded by `env_file` below. They are never written into this file.
module.exports = {
  apps: [{
    name: "webtivora-api",
    cwd: "apps/api",
    script: "dist/server.js",
    interpreter: "node",
    node_args: "--enable-source-maps",
    env_file: "/etc/webtivora/api.env",
    env_production: { NODE_ENV: "production", PORT: 4000, TRUST_PROXY: "true" },
    // ONE instance: the rate limiter keeps its counters in memory. To run several, move it to a shared store (e.g. Redis) first.
    instances: 1, exec_mode: "fork",
    max_memory_restart: "400M", kill_timeout: 12000, // the app drains requests for up to 10 s on SIGTERM
    autorestart: true, max_restarts: 10, min_uptime: "20s",
    out_file: "/var/log/webtivora/api.out.log", error_file: "/var/log/webtivora/api.err.log", merge_logs: true, time: false, // the app logs JSON with its own timestamps
  }],
};
