# Deploy SSESMT no Ubuntu sem Docker

## Informações do Servidor
- **IP**: 147.93.146.61
- **SSH**: root@147.93.146.61
- **Senha**: 7Wyr1Tb6wAa
- **Diretório do projeto**: /var/www/ssesmt

## Pré-requisitos

### 1. Conectar ao servidor
```bash
ssh root@147.93.146.61
cd /var/www/ssesmt
```

### 2. Atualizar sistema
```bash
apt update && apt upgrade -y
```

## Instalação das Dependências

### 3. Instalar Node.js (versão LTS)
```bash
# Instalar NodeSource repository
curl -fsSL https://deb.nodesource.com/setup_lts.x | sudo -E bash -

# Instalar Node.js
apt install -y nodejs

# Verificar instalação
node --version
npm --version
```

### 4. Instalar PostgreSQL
```bash
# Instalar PostgreSQL
apt install -y postgresql postgresql-contrib

# Iniciar e habilitar PostgreSQL
systemctl start postgresql
systemctl enable postgresql

# Verificar status
systemctl status postgresql
```

### 5. Instalar Redis
```bash
# Instalar Redis
apt install -y redis-server

# Configurar Redis para iniciar automaticamente
systemctl start redis-server
systemctl enable redis-server

# Verificar status
systemctl status redis-server

# Testar Redis
redis-cli ping
```

### 6. Instalar PM2 globalmente
```bash
npm install -g pm2

# Configurar PM2 para iniciar automaticamente
pm2 startup
# Execute o comando que aparecer na saída
```

### 7. Instalar Nginx
```bash
apt install -y nginx

# Iniciar e habilitar Nginx
systemctl start nginx
systemctl enable nginx

# Verificar status
systemctl status nginx
```

## Configuração do Banco de Dados

### 8. Configurar PostgreSQL
```bash
# Entrar como usuário postgres
sudo -u postgres psql

# Dentro do PostgreSQL, executar:
CREATE DATABASE ssesmt;
CREATE USER ssesmt_user WITH PASSWORD 'ssesmt_prod_password_2024';
GRANT ALL PRIVILEGES ON DATABASE ssesmt TO ssesmt_user;
ALTER USER ssesmt_user CREATEDB;
\q
```

### 9. Configurar acesso ao PostgreSQL
```bash
# Editar arquivo de configuração
nano /etc/postgresql/*/main/pg_hba.conf

# Adicionar linha (substitua * pela versão do PostgreSQL):
# local   ssesmt          ssesmt_user                     md5

# Reiniciar PostgreSQL
systemctl restart postgresql
```

## Configuração do Projeto

### 10. Configurar variáveis de ambiente
```bash
cd /var/www/ssesmt

# Fazer backup do .env atual
cp .env .env.backup.$(date +%Y%m%d_%H%M%S)

# Editar .env para produção sem Docker
nano .env
```

**Conteúdo do .env para produção:**
```env
# Configurações básicas
JWT_SECRET=prod-jwt-secret-key-change-this-in-production-2024
JWT_EXPIRES_IN=1h
JWT_REFRESH_EXPIRES_IN=7d
NODE_ENV=production

# URLs
VITE_API_URL=http://147.93.146.61:5002/api

# Portas
BACKEND_PORT=5002
FRONTEND_PORT=5173

# Banco de dados (sem Docker)
DB_TYPE=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ssesmt
DB_USER=ssesmt_user
DB_PASSWORD=ssesmt_prod_password_2024

# Redis (sem Docker)
REDIS_URL=redis://localhost:6379

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:5173,http://147.93.146.61:5173,http://147.93.146.61:3000,http://147.93.146.61

# Configuração para inicialização automática do banco
AUTO_INIT_DB=true

# Email (configurar conforme necessário)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=seu-email@gmail.com
EMAIL_PASS=sua-senha-de-app
EMAIL_FROM=SSESMT Sistema <seu-email@gmail.com>
BACKUP_EMAIL=backup@suaempresa.com

# Sentry (opcional)
SENTRY_DSN=https://sua-chave-sentry@sentry.io/projeto
```

### 11. Instalar dependências do backend
```bash
cd /var/www/ssesmt/backend

# Limpar cache npm
npm cache clean --force

# Instalar dependências
npm install

# Verificar se puppeteer foi instalado corretamente
npm list puppeteer
```

### 12. Instalar dependências do frontend
```bash
cd /var/www/ssesmt/frontend

# Limpar cache npm
npm cache clean --force

# Instalar dependências
npm install

# Fazer build para produção
npm run build
```

### 13. Configurar PM2
```bash
cd /var/www/ssesmt

# Atualizar ecosystem.config.js para ambiente sem Docker
nano ecosystem.config.js
```

**Conteúdo atualizado do ecosystem.config.js:**
```javascript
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
```

### 14. Criar diretórios de log
```bash
mkdir -p /var/log/pm2
mkdir -p /var/run/pm2
chown -R root:root /var/log/pm2
chown -R root:root /var/run/pm2
```

## Configuração do Nginx

### 15. Configurar Nginx como proxy reverso
```bash
# Criar configuração do site
nano /etc/nginx/sites-available/ssesmt
```

**Conteúdo da configuração do Nginx:**
```nginx
server {
    listen 80;
    server_name 147.93.146.61;

    # Servir arquivos estáticos do frontend
    location / {
        root /var/www/ssesmt/frontend/dist;
        try_files $uri $uri/ /index.html;
        
        # Headers para SPA
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        add_header Pragma "no-cache";
        add_header Expires "0";
    }

    # Proxy para API do backend
    location /api/ {
        proxy_pass http://localhost:5002;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # Logs
    access_log /var/log/nginx/ssesmt_access.log;
    error_log /var/log/nginx/ssesmt_error.log;
}
```

### 16. Ativar configuração do Nginx
```bash
# Criar link simbólico
ln -s /etc/nginx/sites-available/ssesmt /etc/nginx/sites-enabled/

# Remover configuração padrão
rm -f /etc/nginx/sites-enabled/default

# Testar configuração
nginx -t

# Reiniciar Nginx
systemctl restart nginx
```

## Inicialização do Sistema

### 17. Inicializar banco de dados
```bash
cd /var/www/ssesmt/backend

# Executar script de inicialização
npm run db:init
```

### 18. Iniciar backend com PM2
```bash
cd /var/www/ssesmt

# Iniciar aplicação
pm2 start ecosystem.config.js

# Salvar configuração PM2
pm2 save

# Verificar status
pm2 status
pm2 logs ssesmt-backend
```

## Verificação e Testes

### 19. Verificar serviços
```bash
# Verificar PostgreSQL
systemctl status postgresql

# Verificar Redis
systemctl status redis-server
redis-cli ping

# Verificar Nginx
systemctl status nginx

# Verificar PM2
pm2 status

# Verificar logs do backend
pm2 logs ssesmt-backend --lines 50
```

### 20. Testar aplicação
```bash
# Testar API
curl http://localhost:5002/api/health

# Testar frontend via Nginx
curl http://147.93.146.61/

# Verificar se arquivos estáticos estão sendo servidos
curl -I http://147.93.146.61/
```

## URLs de Acesso Final

- **Frontend**: http://147.93.146.61/
- **API**: http://147.93.146.61/api/
- **Backend direto**: http://147.93.146.61:5002/api/

## Comandos Úteis para Manutenção

```bash
# Reiniciar backend
pm2 restart ssesmt-backend

# Ver logs em tempo real
pm2 logs ssesmt-backend --lines 100 -f

# Parar aplicação
pm2 stop ssesmt-backend

# Reiniciar todos os serviços
systemctl restart postgresql redis-server nginx
pm2 restart all

# Verificar uso de recursos
pm2 monit

# Backup do banco
pg_dump -U ssesmt_user -h localhost ssesmt > backup_$(date +%Y%m%d_%H%M%S).sql
```

## Troubleshooting

### Se o backend não iniciar:
1. Verificar logs: `pm2 logs ssesmt-backend`
2. Verificar conexão com banco: `psql -U ssesmt_user -h localhost -d ssesmt`
3. Verificar Redis: `redis-cli ping`
4. Verificar porta: `netstat -tlnp | grep 5002`

### Se o frontend não carregar:
1. Verificar Nginx: `nginx -t && systemctl status nginx`
2. Verificar arquivos: `ls -la /var/www/ssesmt/frontend/dist/`
3. Verificar logs: `tail -f /var/log/nginx/ssesmt_error.log`

### Se houver erro de permissões:
```bash
chown -R root:root /var/www/ssesmt
chmod -R 755 /var/www/ssesmt
```
