module.exports = {
  apps: [{
    name: 'ssesmt-backend',
    script: './backend/src/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development',
      DEBUG_SST: 'true'
    },
    env_production: {
      NODE_ENV: 'production',
      DEBUG_SST: 'false'
    },
    // Configurações de segurança
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    // Não logar dados sensíveis
    merge_logs: true,
    log_date_format: 'YYYY-MM-DD HH:mm Z'
  }]
};