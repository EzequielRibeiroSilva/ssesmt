#!/bin/bash

# ===========================================
# CONFIGURAÇÃO SITE INSTITUCIONAL - SSESMT
# Para quando criar o site em ssesmt.com.br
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
INSTITUTIONAL_DIR="/var/www/institutional"
APP_DOMAIN="app.ssesmt.com.br"
INSTITUTIONAL_DOMAIN="ssesmt.com.br"

echo "🏢 CONFIGURANDO SITE INSTITUCIONAL"
echo "=================================="
echo "App: $APP_DOMAIN"
echo "Site: $INSTITUTIONAL_DOMAIN"
echo ""

log_warning "ESTE SCRIPT DEVE SER EXECUTADO APENAS QUANDO VOCÊ TIVER O SITE INSTITUCIONAL PRONTO!"
read -p "Deseja continuar? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    log_info "Configuração cancelada"
    exit 0
fi

# ETAPA 1: CRIAR DIRETÓRIO PARA SITE INSTITUCIONAL
log_info "ETAPA 1: Criando diretório para site institucional..."
sudo mkdir -p $INSTITUTIONAL_DIR
sudo chown -R $USER:$USER $INSTITUTIONAL_DIR
log_success "Diretório criado: $INSTITUTIONAL_DIR"

# ETAPA 2: CRIAR CONFIGURAÇÃO NGINX PARA SITE INSTITUCIONAL
log_info "ETAPA 2: Criando configuração NGINX para site institucional..."

sudo tee /etc/nginx/sites-available/institutional << EOF
# ===========================================
# SITE INSTITUCIONAL - SSESMT
# ===========================================

# Servidor para site institucional
server {
    listen 80;
    server_name $INSTITUTIONAL_DOMAIN www.$INSTITUTIONAL_DOMAIN;
    
    # Logs específicos do site institucional
    access_log /var/log/nginx/institutional_access.log;
    error_log /var/log/nginx/institutional_error.log;
    
    # Configurações de segurança
    server_tokens off;
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    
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
    
    # Servir arquivos do site institucional
    location / {
        root $INSTITUTIONAL_DIR;
        index index.html index.php;
        try_files \$uri \$uri/ /index.html;
        
        # Cache para arquivos estáticos
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    # Redirecionamento para aplicação (opcional)
    location /app {
        return 301 https://$APP_DOMAIN\$request_uri;
    }
    
    location /sistema {
        return 301 https://$APP_DOMAIN;
    }
    
    location /login {
        return 301 https://$APP_DOMAIN;
    }
    
    # Bloquear acesso a arquivos sensíveis
    location ~ /\. {
        deny all;
    }
    
    location ~ \.(env|log|conf)$ {
        deny all;
    }
}

# Redirecionamento www para domínio principal
server {
    listen 80;
    server_name www.$INSTITUTIONAL_DOMAIN;
    return 301 http://$INSTITUTIONAL_DOMAIN\$request_uri;
}
EOF

log_success "Configuração NGINX criada"

# ETAPA 3: HABILITAR SITE INSTITUCIONAL
log_info "ETAPA 3: Habilitando site institucional..."
sudo ln -sf /etc/nginx/sites-available/institutional /etc/nginx/sites-enabled/
log_success "Site institucional habilitado"

# ETAPA 4: CRIAR PÁGINA TEMPORÁRIA
log_info "ETAPA 4: Criando página temporária..."
cat > $INSTITUTIONAL_DIR/index.html << 'EOF'
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>SSESMT - Sistema de Segurança e Saúde no Trabalho</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
        }
        .container {
            text-align: center;
            max-width: 600px;
            padding: 2rem;
            background: rgba(255,255,255,0.1);
            border-radius: 20px;
            backdrop-filter: blur(10px);
            box-shadow: 0 8px 32px rgba(0,0,0,0.3);
        }
        h1 { font-size: 3rem; margin-bottom: 1rem; }
        p { font-size: 1.2rem; margin-bottom: 2rem; opacity: 0.9; }
        .btn {
            display: inline-block;
            padding: 15px 30px;
            background: #4CAF50;
            color: white;
            text-decoration: none;
            border-radius: 50px;
            font-weight: bold;
            transition: all 0.3s ease;
            margin: 10px;
        }
        .btn:hover {
            background: #45a049;
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        }
        .features {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1rem;
            margin-top: 2rem;
        }
        .feature {
            background: rgba(255,255,255,0.1);
            padding: 1rem;
            border-radius: 10px;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>🛡️ SSESMT</h1>
        <p>Sistema de Segurança e Saúde no Trabalho</p>
        <p>Gerencie EPIs, colaboradores e conformidade de forma inteligente e eficiente.</p>
        
        <a href="https://app.ssesmt.com.br" class="btn">🚀 Acessar Sistema</a>
        <a href="#contato" class="btn">📞 Contato</a>
        
        <div class="features">
            <div class="feature">
                <h3>🦺 Gestão de EPIs</h3>
                <p>Controle completo de equipamentos de proteção</p>
            </div>
            <div class="feature">
                <h3>👥 Colaboradores</h3>
                <p>Cadastro e acompanhamento de funcionários</p>
            </div>
            <div class="feature">
                <h3>📊 Relatórios</h3>
                <p>Analytics e relatórios detalhados</p>
            </div>
            <div class="feature">
                <h3>✅ Conformidade</h3>
                <p>Atendimento às normas de segurança</p>
            </div>
        </div>
    </div>
</body>
</html>
EOF

log_success "Página temporária criada"

# ETAPA 5: TESTAR CONFIGURAÇÃO
log_info "ETAPA 5: Testando configuração..."
if sudo nginx -t; then
    sudo systemctl reload nginx
    log_success "Configuração aplicada com sucesso"
else
    log_error "Erro na configuração do NGINX"
    exit 1
fi

# ETAPA 6: CONFIGURAR SSL PARA SITE INSTITUCIONAL
log_info "ETAPA 6: Configurando SSL para site institucional..."
if sudo certbot --nginx -d $INSTITUTIONAL_DOMAIN -d www.$INSTITUTIONAL_DOMAIN --email admin@ssesmt.com.br --agree-tos --non-interactive; then
    log_success "SSL configurado para site institucional"
else
    log_warning "Falha ao configurar SSL - execute manualmente: sudo certbot --nginx -d $INSTITUTIONAL_DOMAIN"
fi

echo ""
log_success "SITE INSTITUCIONAL CONFIGURADO!"
echo ""
log_info "Próximos passos:"
echo "1. Substitua o conteúdo em $INSTITUTIONAL_DIR pelo seu site real"
echo "2. Teste o acesso: https://$INSTITUTIONAL_DOMAIN"
echo "3. Verifique redirecionamentos para a aplicação"
echo ""
log_info "URLs configuradas:"
echo "- Site institucional: https://$INSTITUTIONAL_DOMAIN"
echo "- Aplicação SSESMT: https://$APP_DOMAIN"
echo "- Redirecionamentos: /app, /sistema, /login → aplicação"
echo ""
log_warning "IMPORTANTE:"
echo "- Coloque os arquivos do seu site em: $INSTITUTIONAL_DIR"
echo "- A aplicação continua funcionando normalmente em app.ssesmt.com.br"
echo "- Os dois sites são independentes"
EOF

log_success "Configuração concluída!"
