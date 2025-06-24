module.exports = {
  apps: [
    {
      name: 'ssesmt-backend',
      script: './backend/src/server.js',
      cwd: '/var/www/ssesmt',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 5002
      },
      env_file: '.env',
      log_file: '/var/log/pm2/ssesmt-backend.log',
      out_file: '/var/log/pm2/ssesmt-backend-out.log',
      error_file: '/var/log/pm2/ssesmt-backend-error.log',
      pid_file: '/var/run/pm2/ssesmt-backend.pid',
      merge_logs: true,
      time: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      restart_delay: 4000,
      max_restarts: 10,
      min_uptime: '10s',
      kill_timeout: 5000,
      listen_timeout: 3000,
      wait_ready: true,
      shutdown_with_message: true
    }
  ]
};