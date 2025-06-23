#!/bin/bash

# ===========================================
# CONFIGURAÇÃO SSL - SSESMT
# Let's Encrypt + Certbot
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
EMAIL="admin@ssesmt.com.br"  # AJUSTAR CONFORME SEU EMAIL

echo "🔒 CONFIGURANDO SSL PARA SSESMT"
echo "==============================="
echo "Domínio: $DOMAIN"
echo "Email: $EMAIL"
echo ""

# Verificar se o domínio está apontando para este servidor
log_info "Verificando DNS do domínio..."
CURRENT_IP=$(curl -s ifconfig.me)
DOMAIN_IP=$(dig +short $DOMAIN | tail -n1)

echo "IP do servidor: $CURRENT_IP"
echo "IP do domínio: $DOMAIN_IP"

if [ "$CURRENT_IP" != "$DOMAIN_IP" ]; then
    log_warning "O DNS do domínio não aponta para este servidor!"
    log_warning "Configure o DNS antes de continuar com o SSL"
    read -p "Deseja continuar mesmo assim? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        log_info "Configuração SSL cancelada"
        exit 0
    fi
fi

# ETAPA 1: VERIFICAR NGINX
log_info "ETAPA 1: Verificando NGINX..."
if ! sudo systemctl is-active --quiet nginx; then
    log_error "NGINX não está rodando"
    exit 1
fi

if ! sudo nginx -t; then
    log_error "Configuração do NGINX inválida"
    exit 1
fi

log_success "NGINX está funcionando"

# ETAPA 2: INSTALAR CERTBOT (se não estiver instalado)
log_info "ETAPA 2: Verificando Certbot..."
if ! command -v certbot &> /dev/null; then
    log_info "Instalando Certbot..."
    sudo apt update
    sudo apt install certbot python3-certbot-nginx -y
fi
log_success "Certbot disponível"

# ETAPA 3: OBTER CERTIFICADO SSL
log_info "ETAPA 3: Obtendo certificado SSL..."

# Parar temporariamente o NGINX para o desafio standalone (se necessário)
log_info "Obtendo certificado para $DOMAIN..."

# Tentar com nginx plugin primeiro
if sudo certbot --nginx -d $DOMAIN --email $EMAIL --agree-tos --non-interactive --redirect; then
    log_success "Certificado SSL obtido com sucesso!"
else
    log_warning "Falha com plugin nginx, tentando método standalone..."
    
    # Parar nginx temporariamente
    sudo systemctl stop nginx
    
    # Tentar standalone
    if sudo certbot certonly --standalone -d $DOMAIN --email $EMAIL --agree-tos --non-interactive; then
        log_success "Certificado SSL obtido com método standalone!"
        
        # Reconfigurar nginx para SSL
        log_info "Reconfigurando NGINX para SSL..."
        
        sudo tee /etc/nginx/sites-available/ssesmt << 'EOF'
# ===========================================
# CONFIGURAÇÃO NGINX - SSESMT COM SSL
# ===========================================

# Rate limiting
limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
limit_req_zone $binary_remote_addr zone=login:10m rate=5r/m;

# Upstream para o backend
upstream backend {
    server 127.0.0.1:3000;
    keepalive 32;
}

# Redirecionamento HTTP para HTTPS
server {
    listen 80;
    server_name app.ssesmt.com.br;
    return 301 https://$server_name$request_uri;
}

# COMENTADO: Redirecionamento removido para não interferir com site institucional futuro
# Descomente apenas se quiser redirecionar temporariamente
# server {
#     listen 80;
#     server_name ssesmt.com.br www.ssesmt.com.br;
#     return 301 https://app.ssesmt.com.br$request_uri;
# }

# Servidor HTTPS principal
server {
    listen 443 ssl http2;
    server_name app.ssesmt.com.br;
    
    # Certificados SSL
    ssl_certificate /etc/letsencrypt/live/app.ssesmt.com.br/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/app.ssesmt.com.br/privkey.pem;
    
    # Configurações SSL
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    
    # HSTS
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    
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
        root /var/www/ssesmt/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
        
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
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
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
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # Servir uploads do backend
    location /uploads/ {
        alias /var/www/ssesmt/backend/uploads/;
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
EOF
        
        # Reiniciar nginx
        sudo systemctl start nginx
        
    else
        log_error "Falha ao obter certificado SSL"
        sudo systemctl start nginx
        exit 1
    fi
fi

# ETAPA 4: CONFIGURAR RENOVAÇÃO AUTOMÁTICA
log_info "ETAPA 4: Configurando renovação automática..."

# Criar script de renovação
sudo tee /etc/cron.d/certbot-renew << 'EOF'
# Renovar certificados SSL automaticamente
0 12 * * * root test -x /usr/bin/certbot && perl -e 'sleep int(rand(43200))' && certbot -q renew --nginx
EOF

log_success "Renovação automática configurada"

# ETAPA 5: TESTAR CONFIGURAÇÃO
log_info "ETAPA 5: Testando configuração..."
if sudo nginx -t; then
    sudo systemctl reload nginx
    log_success "Configuração SSL aplicada"
else
    log_error "Erro na configuração SSL"
    exit 1
fi

# ETAPA 6: VERIFICAR CERTIFICADO
log_info "ETAPA 6: Verificando certificado..."
if sudo certbot certificates | grep -q $DOMAIN; then
    log_success "Certificado SSL ativo"
else
    log_warning "Problema com o certificado"
fi

echo ""
log_success "SSL CONFIGURADO COM SUCESSO!"
echo ""
log_info "Teste o acesso HTTPS: https://$DOMAIN"
log_info "Verificar SSL: https://www.ssllabs.com/ssltest/analyze.html?d=$DOMAIN"
echo ""
log_info "Comandos úteis:"
echo "- Ver certificados: sudo certbot certificates"
echo "- Renovar manualmente: sudo certbot renew"
echo "- Testar renovação: sudo certbot renew --dry-run"
