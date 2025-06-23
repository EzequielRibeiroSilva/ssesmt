# 🚀 GUIA COMPLETO DE DEPLOY - DIGITALOCEAN

## Sistema SSESMT - Produção

Este guia contém todos os passos para fazer o deploy completo do Sistema SSESMT na DigitalOcean.

---

## 📋 PRÉ-REQUISITOS

### No seu Droplet DigitalOcean:
- Ubuntu 20.04+ ou Debian 11+
- Acesso root via SSH
- Domínio apontando para o IP do servidor (opcional)
- Pelo menos 2GB RAM e 25GB de disco

### Informações necessárias:
- IP do seu Droplet
- Domínio da aplicação: `app.ssesmt.com.br`
- Email para SSL: `admin@ssesmt.com.br`
- Senha do banco de dados

---

## 🚀 EXECUÇÃO DO DEPLOY

### **PASSO 1: Conectar ao Droplet**
```bash
ssh root@SEU_IP_DO_DROPLET
```

### **PASSO 2: Clonar o repositório**
```bash
cd /var/www
git clone https://github.com/EzequielRibeiroSilva/ssesmt.git
cd ssesmt
```

### **PASSO 3: Executar deploy automático**
```bash
# Dar permissão de execução
chmod +x deploy-digitalocean.sh
chmod +x configure-nginx.sh
chmod +x configure-ssl.sh
chmod +x health-check.sh

# Executar deploy principal
./deploy-digitalocean.sh
```

### **PASSO 4: Configurar variáveis de ambiente**
```bash
cd /var/www/ssesmt/backend
nano .env
```

**Configure estas variáveis importantes:**
```env
# Database
DB_PASSWORD=SUA_SENHA_SEGURA_AQUI

# CORS - Ajustar para seu domínio
CORS_ORIGIN=https://app.ssesmt.com.br,https://ssesmt.com.br

# Frontend URL
FRONTEND_URL=https://app.ssesmt.com.br

# JWT Secrets (manter os existentes)
JWT_SECRET=Xoyfp3U29SqnVQ4Mi4oqLWwJHGZwwP9J8+Xzl55MjO1GIFHsP+ctSTavX6Mwp4sfmIREkFqqw5uFQqrHyQWDBA==
```

### **PASSO 5: Configurar NGINX**
```bash
./configure-nginx.sh
```

### **PASSO 6: Configurar SSL (se tiver domínio)**
```bash
# Editar o script com seu domínio (já configurado para app.ssesmt.com.br)
nano configure-ssl.sh
# Verificar: DOMAIN="app.ssesmt.com.br"
# Verificar: EMAIL="admin@ssesmt.com.br"

# Executar configuração SSL
./configure-ssl.sh
```

### **PASSO 7: Verificar se tudo está funcionando**
```bash
./health-check.sh
```

---

## 🔧 CONFIGURAÇÕES MANUAIS

### **Configurar senha do banco de dados:**
```bash
sudo -u postgres psql
ALTER USER ssesmt_user WITH PASSWORD 'sua_senha_segura_aqui';
\q
```

### **Atualizar arquivo .env com a senha:**
```bash
cd /var/www/ssesmt/backend
nano .env
# Alterar: DB_PASSWORD=sua_senha_segura_aqui
```

### **Reiniciar backend após mudanças:**
```bash
pm2 restart ssesmt-backend
```

---

## 📊 MONITORAMENTO

### **Verificar status dos serviços:**
```bash
# Status geral
./health-check.sh

# Status PM2
pm2 status

# Status NGINX
sudo systemctl status nginx

# Status PostgreSQL
sudo systemctl status postgresql
```

### **Ver logs:**
```bash
# Logs do backend
pm2 logs ssesmt-backend

# Logs do NGINX
sudo tail -f /var/log/nginx/ssesmt_error.log

# Logs do sistema
sudo journalctl -f
```

---

## 🌐 ACESSAR A APLICAÇÃO

### **Sem domínio (IP direto):**
- Frontend: `http://SEU_IP`
- Backend API: `http://SEU_IP/api`

### **Com domínio e SSL:**
- Frontend: `https://app.ssesmt.com.br`
- Backend API: `https://app.ssesmt.com.br/api`

### **Domínios configurados:**
- `app.ssesmt.com.br` - Aplicação SSESMT (configurado automaticamente)
- `ssesmt.com.br` - Livre para site institucional futuro
- Não há redirecionamentos automáticos entre os domínios

---

## 🔒 SEGURANÇA

### **Firewall configurado:**
- SSH (22)
- HTTP (80)
- HTTPS (443)
- Backend (3000) - apenas local

### **Rate limiting:**
- API geral: 10 req/s
- Login: 5 req/min

### **Headers de segurança:**
- HSTS
- X-Frame-Options
- X-Content-Type-Options
- X-XSS-Protection

---

## 🛠️ COMANDOS ÚTEIS

### **Gerenciar backend:**
```bash
pm2 start ssesmt-backend    # Iniciar
pm2 stop ssesmt-backend     # Parar
pm2 restart ssesmt-backend  # Reiniciar
pm2 logs ssesmt-backend     # Ver logs
pm2 monit                   # Monitor em tempo real
```

### **Gerenciar NGINX:**
```bash
sudo systemctl start nginx     # Iniciar
sudo systemctl stop nginx      # Parar
sudo systemctl restart nginx   # Reiniciar
sudo systemctl reload nginx    # Recarregar config
sudo nginx -t                  # Testar config
```

### **Gerenciar PostgreSQL:**
```bash
sudo systemctl start postgresql    # Iniciar
sudo systemctl stop postgresql     # Parar
sudo systemctl restart postgresql  # Reiniciar
sudo -u postgres psql -d ssesmt_db # Conectar ao banco
```

### **Atualizar aplicação:**
```bash
cd /var/www/ssesmt
git pull origin main
cd backend && npm ci --production
cd .. && npm ci && npm run build
pm2 restart ssesmt-backend
```

---

## 🆘 SOLUÇÃO DE PROBLEMAS

### **Backend não inicia:**
```bash
# Verificar logs
pm2 logs ssesmt-backend

# Verificar arquivo .env
cat /var/www/ssesmt/backend/.env

# Testar conexão com banco
sudo -u postgres psql -d ssesmt_db -c "SELECT 1;"
```

### **NGINX retorna 502:**
```bash
# Verificar se backend está rodando
pm2 status

# Verificar logs do NGINX
sudo tail -f /var/log/nginx/ssesmt_error.log

# Testar backend diretamente
curl http://localhost:3000/api/health
```

### **SSL não funciona:**
```bash
# Verificar certificado
sudo certbot certificates

# Renovar certificado
sudo certbot renew

# Verificar configuração NGINX
sudo nginx -t
```

---

## 📞 SUPORTE

### **Logs importantes:**
- Backend: `pm2 logs ssesmt-backend`
- NGINX: `/var/log/nginx/ssesmt_error.log`
- Sistema: `sudo journalctl -f`

### **Arquivos de configuração:**
- Backend: `/var/www/ssesmt/backend/.env`
- NGINX: `/etc/nginx/sites-available/ssesmt`
- PM2: `/var/www/ssesmt/backend/ecosystem.config.js`

---

## ✅ CHECKLIST FINAL

- [ ] Deploy executado com sucesso
- [ ] Variáveis de ambiente configuradas
- [ ] Banco de dados funcionando
- [ ] Backend rodando no PM2
- [ ] NGINX configurado
- [ ] SSL configurado (se aplicável)
- [ ] Firewall ativo
- [ ] Aplicação acessível
- [ ] Monitoramento funcionando

---

**🎉 Deploy concluído com sucesso!**
