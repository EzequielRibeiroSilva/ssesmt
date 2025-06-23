#!/bin/bash

# ===========================================
# CONFIGURAÇÃO NGINX - SSESMT
# Proxy Reverso + Servir Frontend
# ===========================================

set -e

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
log_success() { echo -e "${GREEN}✅ $1${NC}"; }
log_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
log_error() { echo -e "${RED}❌ $1${NC}"; }

# Configurações
DOMAIN="app.ssesmt.com.br"  # Subdomínio da aplicação
PROJECT_DIR="/var/www/ssesmt"
NGINX_AVAILABLE="/etc/nginx/sites-available"
NGINX_ENABLED="/etc/nginx/sites-enabled"

echo "🔧 CONFIGURANDO NGINX PARA SSESMT"
echo "================================="
echo "Domínio: $DOMAIN"
echo "Projeto: $PROJECT_DIR"
echo ""

# ETAPA 1: BACKUP DA CONFIGURAÇÃO ATUAL
log_info "ETAPA 1: Fazendo backup da configuração atual..."
sudo cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.backup.$(date +%Y%m%d_%H%M%S)
log_success "Backup criado"

# ETAPA 2: REMOVER CONFIGURAÇÃO PADRÃO
log_info "ETAPA 2: Removendo configuração padrão..."
sudo rm -f $NGINX_ENABLED/default
log_success "Configuração padrão removida"

# ETAPA 3: CRIAR CONFIGURAÇÃO SSESMT
log_info "ETAPA 3: Criando configuração SSESMT..."

sudo tee $NGINX_AVAILABLE/ssesmt << EOF
# ===========================================
# CONFIGURAÇÃO NGINX - SSESMT
# ===========================================

# Rate limiting
limit_req_zone \$binary_remote_addr zone=api:10m rate=10r/s;
limit_req_zone \$binary_remote_addr zone=login:10m rate=5r/m;

# Upstream para o backend
upstream backend {
    server 127.0.0.1:3000;
    keepalive 32;
}

# Servidor principal
server {
    listen 80;
    server_name $DOMAIN;
    
    # Logs
    access_log /var/log/nginx/ssesmt_access.log;
    error_log /var/log/nginx/ssesmt_error.log;
    
    # Configurações de segurança
    server_tokens off;
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Referrer-Policy "strict-origin-when-cross-origin";
    
    # Configurações gerais
    client_max_body_size 10M;
    client_body_timeout 60s;
    client_header_timeout 60s;
    keepalive_timeout 65s;
    
    # Compressão
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types
        text/plain
        text/css
        text/xml
        text/javascript
        application/javascript
        application/xml+rss
        application/json;
    
    # Servir arquivos estáticos do frontend
    location / {
        root $PROJECT_DIR/dist;
        index index.html;
        try_files \$uri \$uri/ /index.html;
        
        # Cache para arquivos estáticos
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    # Proxy para API do backend
    location /api/ {
        # Rate limiting para API
        limit_req zone=api burst=20 nodelay;
        
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # Rate limiting especial para login
    location /api/auth/login {
        limit_req zone=login burst=3 nodelay;
        
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
    
    # Servir uploads do backend
    location /uploads/ {
        alias $PROJECT_DIR/backend/uploads/;
        expires 30d;
        add_header Cache-Control "public";
    }
    
    # Health check
    location /health {
        access_log off;
        return 200 "healthy\n";
        add_header Content-Type text/plain;
    }
    
    # Bloquear acesso a arquivos sensíveis
    location ~ /\. {
        deny all;
    }
    
    location ~ \.(env|log|conf)$ {
        deny all;
    }
}

# COMENTADO: Redirecionamento removido para não interferir com site institucional futuro
# Descomente apenas se quiser redirecionar temporariamente
# server {
#     listen 80;
#     server_name ssesmt.com.br www.ssesmt.com.br;
#     return 301 http://$DOMAIN\$request_uri;
# }
EOF

log_success "Configuração SSESMT criada"

# ETAPA 4: HABILITAR SITE
log_info "ETAPA 4: Habilitando site..."
sudo ln -sf $NGINX_AVAILABLE/ssesmt $NGINX_ENABLED/
log_success "Site habilitado"

# ETAPA 5: TESTAR CONFIGURAÇÃO
log_info "ETAPA 5: Testando configuração..."
if sudo nginx -t; then
    log_success "Configuração válida"
else
    log_error "Erro na configuração do NGINX"
    exit 1
fi

# ETAPA 6: REINICIAR NGINX
log_info "ETAPA 6: Reiniciando NGINX..."
sudo systemctl restart nginx
sudo systemctl enable nginx
log_success "NGINX reiniciado e habilitado"

# ETAPA 7: VERIFICAR STATUS
log_info "ETAPA 7: Verificando status..."
if sudo systemctl is-active --quiet nginx; then
    log_success "NGINX está rodando"
else
    log_error "NGINX não está rodando"
    exit 1
fi

echo ""
log_success "NGINX CONFIGURADO COM SUCESSO!"
echo ""
log_info "Próximos passos:"
echo "1. Teste o acesso: http://$DOMAIN"
echo "2. Configure SSL: sudo certbot --nginx -d $DOMAIN -d www.$DOMAIN"
echo "3. Verifique logs: sudo tail -f /var/log/nginx/ssesmt_*.log"
echo ""
log_warning "IMPORTANTE:"
echo "- Certifique-se que o DNS do domínio aponta para este servidor"
echo "- O backend deve estar rodando na porta 3000 (pm2 status)"
echo "- O frontend deve estar buildado em $PROJECT_DIR/dist"
echo ""
log_info "Comandos úteis:"
echo "- Recarregar NGINX: sudo nginx -s reload"
echo "- Testar config: sudo nginx -t"
echo "- Ver logs: sudo tail -f /var/log/nginx/ssesmt_error.log"
