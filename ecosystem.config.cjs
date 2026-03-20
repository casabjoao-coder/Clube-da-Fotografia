module.exports = {
  apps: [
    {
      name: "clube-da-fotografia",
      script: "npm",
      args: "run start:prod",
      cwd: "/var/www/clube-da-fotografia/current",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      watch: false,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        PORT: 3000
      }
    }
  ]
};
