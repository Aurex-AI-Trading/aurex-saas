module.exports = {
  apps: [
    {
      name: "aurex-saas",
      script: "node_modules/next/dist/bin/next",
      args: "start",
      cwd: "C:\\Projects\\aurex-saas",
      interpreter: "node",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "500M",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
    },
  ],
};
