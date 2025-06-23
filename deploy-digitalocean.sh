#!/bin/bash

# ===========================================
# SCRIPT DE DEPLOY COMPLETO - DIGITALOCEAN
# Sistema SSESMT - Produção
# ===========================================

set -e  # Parar em caso de erro

echo "🚀 INICIANDO DEPLOY SSESMT - DIGITALOCEAN"
echo "=========================================="

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para log colorido
log_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
log_success() { echo -e "${GREEN}✅ $1${NC}"; }
log_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
log_error() { echo -e "${RED}❌ $1${NC}"; }

# Verificar se está rodando como root
if [[ $EUID -eq 0 ]]; then
   log_error "Este script não deve ser executado como root"
   exit 1
fi

# Variáveis de configuração
PROJECT_DIR="/var/www/ssesmt"
DOMAIN="app.ssesmt.com.br"  # Subdomínio da aplicação
EMAIL="admin@ssesmt.com.br"  # Para SSL
DB_NAME="ssesmt_db"
DB_USER="ssesmt_user"

log_info "Configurações:"
echo "  - Diretório: $PROJECT_DIR"
echo "  - Domínio: $DOMAIN"
echo "  - Banco: $DB_NAME"
echo ""

# ETAPA 1: ATUALIZAR SISTEMA
log_info "ETAPA 1: Atualizando sistema..."
sudo apt update && sudo apt upgrade -y
log_success "Sistema atualizado"

# ETAPA 2: INSTALAR DEPENDÊNCIAS
log_info "ETAPA 2: Instalando dependências..."

# Node.js (se não estiver instalado)
if ! command -v node &> /dev/null; then
    log_info "Instalando Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi

# PM2
if ! command -v pm2 &> /dev/null; then
    log_info "Instalando PM2..."
    sudo npm install -g pm2
fi

# NGINX
if ! command -v nginx &> /dev/null; then
    log_info "Instalando NGINX..."
    sudo apt install nginx -y
fi

# PostgreSQL (se não estiver instalado)
if ! command -v psql &> /dev/null; then
    log_info "Instalando PostgreSQL..."
    sudo apt install postgresql postgresql-contrib -y
fi

# Certbot para SSL
if ! command -v certbot &> /dev/null; then
    log_info "Instalando Certbot..."
    sudo apt install certbot python3-certbot-nginx -y
fi

log_success "Dependências instaladas"

# ETAPA 3: CONFIGURAR FIREWALL
log_info "ETAPA 3: Configurando firewall..."
sudo ufw --force enable
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'
sudo ufw allow 3000  # Backend
sudo ufw reload
log_success "Firewall configurado"

# ETAPA 4: CONFIGURAR DIRETÓRIO DO PROJETO
log_info "ETAPA 4: Configurando diretório do projeto..."
sudo mkdir -p $PROJECT_DIR
sudo chown -R $USER:$USER $PROJECT_DIR
log_success "Diretório configurado"

# ETAPA 5: CLONAR/ATUALIZAR REPOSITÓRIO
log_info "ETAPA 5: Clonando/atualizando repositório..."
if [ -d "$PROJECT_DIR/.git" ]; then
    log_info "Atualizando repositório existente..."
    cd $PROJECT_DIR
    git pull origin main
else
    log_info "Clonando repositório..."
    git clone https://github.com/EzequielRibeiroSilva/ssesmt.git $PROJECT_DIR
    cd $PROJECT_DIR
fi
log_success "Repositório atualizado"

# ETAPA 6: INSTALAR DEPENDÊNCIAS DO PROJETO
log_info "ETAPA 6: Instalando dependências do projeto..."

# Backend
log_info "Instalando dependências do backend..."
cd $PROJECT_DIR/backend
npm ci --production

# Frontend
log_info "Instalando dependências do frontend..."
cd $PROJECT_DIR
npm ci
log_success "Dependências instaladas"

# ETAPA 7: CONFIGURAR BANCO DE DADOS
log_info "ETAPA 7: Configurando banco de dados..."

# Iniciar PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Criar banco e usuário (se não existirem)
sudo -u postgres psql << EOF
SELECT 'CREATE DATABASE $DB_NAME' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '$DB_NAME')\gexec
DO \$\$
BEGIN
   IF NOT EXISTS (SELECT FROM pg_catalog.pg_user WHERE usename = '$DB_USER') THEN
      CREATE USER $DB_USER WITH ENCRYPTED PASSWORD 'senha_temporaria_123';
   END IF;
END
\$\$;
GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;
ALTER USER $DB_USER CREATEDB;
\q
EOF

log_success "Banco de dados configurado"

# ETAPA 8: CONFIGURAR VARIÁVEIS DE AMBIENTE
log_info "ETAPA 8: Configurando variáveis de ambiente..."
cd $PROJECT_DIR/backend

# Copiar arquivo de produção se não existir
if [ ! -f .env ]; then
    cp .env.production .env
    log_warning "Arquivo .env criado. CONFIGURE AS VARIÁVEIS ANTES DE CONTINUAR!"
    log_warning "Edite: $PROJECT_DIR/backend/.env"
    echo ""
    echo "Variáveis importantes para configurar:"
    echo "  - DB_PASSWORD (senha do banco)"
    echo "  - JWT_SECRET (chave JWT)"
    echo "  - CORS_ORIGIN (seu domínio)"
    echo "  - FRONTEND_URL (seu domínio)"
    echo ""
    read -p "Pressione ENTER após configurar o arquivo .env..."
fi

log_success "Variáveis de ambiente configuradas"

# ETAPA 9: EXECUTAR MIGRAÇÕES
log_info "ETAPA 9: Executando migrações do banco..."
cd $PROJECT_DIR/backend
npm run migrate 2>/dev/null || log_warning "Comando migrate não encontrado - execute manualmente se necessário"
log_success "Migrações executadas"

# ETAPA 10: BUILD DO FRONTEND
log_info "ETAPA 10: Fazendo build do frontend..."
cd $PROJECT_DIR
npm run build
log_success "Build do frontend concluído"

# ETAPA 11: CONFIGURAR PM2
log_info "ETAPA 11: Configurando PM2..."
cd $PROJECT_DIR/backend

# Criar arquivo ecosystem.config.js
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'ssesmt-backend',
    script: 'src/server.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: '/var/log/pm2/ssesmt-error.log',
    out_file: '/var/log/pm2/ssesmt-out.log',
    log_file: '/var/log/pm2/ssesmt.log',
    time: true,
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=1024'
  }]
};
EOF

# Criar diretório de logs
sudo mkdir -p /var/log/pm2
sudo chown -R $USER:$USER /var/log/pm2

# Iniciar aplicação
pm2 start ecosystem.config.js
pm2 save
pm2 startup

log_success "PM2 configurado e aplicação iniciada"

echo ""
log_success "DEPLOY BÁSICO CONCLUÍDO!"
echo ""
log_warning "PRÓXIMOS PASSOS MANUAIS:"
echo "1. Configure o arquivo .env com suas credenciais reais"
echo "2. Execute: ./configure-nginx.sh (próximo script)"
echo "3. Configure SSL com: sudo certbot --nginx -d $DOMAIN"
echo "4. Teste a aplicação"
echo ""
log_info "Logs da aplicação: pm2 logs ssesmt-backend"
log_info "Status da aplicação: pm2 status"
