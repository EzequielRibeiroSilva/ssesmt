# 📋 Documentação do Servidor SSESMT

## 🖥️ Informações do Servidor

- **IP**: 147.93.146.61
- **SSH**: root@147.93.146.61
- **Senha**: 7Wyr1Tb6wAa
- **Diretório do projeto**: /var/www/ssesmt
- **Sistema**: Ubuntu 24.04 LTS

## 🌐 URLs de Acesso

- **Frontend**: https://app.ssesmt.com.br/
- **API**: https://app.ssesmt.com.br/api/
- **Backend direto**: http://147.93.146.61:5002/api/ (acesso interno)

## 🔧 Serviços Instalados

### Node.js
- **Versão**: v22.17.0
- **NPM**: 10.9.2
- **Localização**: /usr/bin/node

### PostgreSQL
- **Versão**: 16
- **Banco**: ssesmt
- **Usuário**: ssesmt_user
- **Senha**: ssesmt_prod_password_2024
- **Porta**: 5432

### Redis
- **Versão**: 7.0
- **Porta**: 6379
- **URL**: redis://localhost:6379

### PM2
- **Processo**: ssesmt-backend
- **Arquivo de config**: /var/www/ssesmt/ecosystem.config.js
- **Auto-start**: Habilitado

### Nginx
- **Versão**: 1.24.0
- **Config**: /etc/nginx/sites-available/ssesmt
- **Logs**: /var/log/nginx/

## 📊 Comandos de Status

### Verificar todos os serviços
```bash
# Status geral
systemctl status postgresql nginx redis-server
pm2 status

# Verificar portas em uso
ss -tlnp | grep -E ':80|:5002|:5432|:6379'

# Verificar processos
ps aux | grep -E 'nginx|postgres|redis|node'
```

### PostgreSQL
```bash
# Status do serviço
systemctl status postgresql

# Conectar ao banco
psql -U ssesmt_user -h localhost -d ssesmt

# Verificar conexões ativas
sudo -u postgres psql -c "SELECT * FROM pg_stat_activity;"

# Verificar tamanho do banco
sudo -u postgres psql -c "SELECT pg_size_pretty(pg_database_size('ssesmt'));"
```

### Redis
```bash
# Status do serviço
systemctl status redis-server

# Testar conexão
redis-cli ping

# Informações do Redis
redis-cli info

# Ver chaves armazenadas
redis-cli keys "*"
```

### PM2 (Backend)
```bash
# Status detalhado
pm2 status
pm2 show ssesmt-backend

# Monitoramento em tempo real
pm2 monit

# Reiniciar aplicação
pm2 restart ssesmt-backend

# Parar aplicação
pm2 stop ssesmt-backend

# Iniciar aplicação
pm2 start ssesmt-backend
```

### Nginx
```bash
# Status do serviço
systemctl status nginx

# Testar configuração
nginx -t

# Recarregar configuração
nginx -s reload

# Verificar sites habilitados
ls -la /etc/nginx/sites-enabled/
```

## 📝 Comandos de Logs

### Logs do Sistema
```bash
# Logs gerais do sistema
journalctl -f

# Logs de um serviço específico
journalctl -u nginx -f
journalctl -u postgresql -f
journalctl -u redis-server -f
```

### Logs do Backend (PM2)
```bash
# Logs em tempo real
pm2 logs ssesmt-backend

# Últimas 50 linhas
pm2 logs ssesmt-backend --lines 50

# Apenas erros
pm2 logs ssesmt-backend --err

# Limpar logs
pm2 flush
```

### Logs do Nginx
```bash
# Log de acesso
tail -f /var/log/nginx/ssesmt_access.log

# Log de erros
tail -f /var/log/nginx/ssesmt_error.log

# Logs gerais do Nginx
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

### Logs do PostgreSQL
```bash
# Logs do PostgreSQL
tail -f /var/log/postgresql/postgresql-16-main.log

# Logs via journalctl
journalctl -u postgresql -f
```

## 🔄 Comandos de Manutenção

### Reiniciar Serviços
```bash
# Reiniciar todos os serviços
systemctl restart postgresql redis-server nginx
pm2 restart ssesmt-backend

# Reiniciar serviços individuais
systemctl restart postgresql
systemctl restart redis-server
systemctl restart nginx
pm2 restart ssesmt-backend
```

### Backup do Banco de Dados
```bash
# Criar backup
pg_dump -U ssesmt_user -h localhost ssesmt > backup_$(date +%Y%m%d_%H%M%S).sql

# Restaurar backup
psql -U ssesmt_user -h localhost -d ssesmt < backup_arquivo.sql
```

### Limpeza de Logs
```bash
# Limpar logs do PM2
pm2 flush

# Limpar logs antigos do sistema
journalctl --vacuum-time=7d

# Limpar logs do Nginx (cuidado!)
> /var/log/nginx/access.log
> /var/log/nginx/error.log
```

### Atualizar Dependências
```bash
cd /var/www/ssesmt/backend
npm update

cd /var/www/ssesmt/frontend
npm update
```

## 🚨 Troubleshooting

### Backend não inicia
```bash
# Verificar logs
pm2 logs ssesmt-backend --lines 100

# Verificar arquivo de configuração
cat /var/www/ssesmt/.env

# Testar conexão com banco
psql -U ssesmt_user -h localhost -d ssesmt -c "SELECT 1;"

# Verificar porta
ss -tlnp | grep :5002
```

### Frontend não carrega
```bash
# Verificar Nginx
nginx -t
systemctl status nginx

# Verificar arquivos do build
ls -la /var/www/ssesmt/frontend/dist/

# Verificar logs do Nginx
tail -f /var/log/nginx/ssesmt_error.log
```

### Banco de dados com problemas
```bash
# Verificar status
systemctl status postgresql

# Verificar conexões
sudo -u postgres psql -c "SELECT * FROM pg_stat_activity WHERE datname='ssesmt';"

# Reiniciar PostgreSQL
systemctl restart postgresql
```

### Redis com problemas
```bash
# Verificar status
systemctl status redis-server

# Testar conexão
redis-cli ping

# Verificar configuração
cat /etc/redis/redis.conf | grep -v "^#" | grep -v "^$"
```

## 📁 Estrutura de Arquivos Importantes

```
/var/www/ssesmt/
├── .env                     # Variáveis de ambiente
├── ecosystem.config.js      # Configuração do PM2
├── backend/                 # Código do backend
│   ├── src/server.js       # Arquivo principal
│   └── package.json        # Dependências
├── frontend/               # Código do frontend
│   ├── dist/              # Build de produção
│   └── package.json       # Dependências
└── logs/                  # Logs da aplicação

/etc/nginx/sites-available/ssesmt  # Configuração do Nginx
/var/log/nginx/                    # Logs do Nginx
/var/log/pm2/                      # Logs do PM2
```

## 🔐 Informações de Segurança

### Credenciais do Banco
- **Host**: localhost
- **Porta**: 5432
- **Banco**: ssesmt
- **Usuário**: ssesmt_user
- **Senha**: ssesmt_prod_password_2024

### JWT Secret
- **Chave**: prod-jwt-secret-key-change-this-in-production-2024
- **Expiração**: 1h
- **Refresh**: 7d

## 📞 Comandos de Emergência

### Parar tudo
```bash
pm2 stop all
systemctl stop nginx postgresql redis-server
```

### Iniciar tudo
```bash
systemctl start postgresql redis-server nginx
pm2 start all
```

### Reset completo (CUIDADO!)
```bash
# Parar serviços
pm2 stop all
systemctl stop nginx

# Limpar logs
pm2 flush
> /var/log/nginx/access.log
> /var/log/nginx/error.log

# Reiniciar serviços
systemctl restart postgresql redis-server
pm2 restart all
systemctl start nginx
```
