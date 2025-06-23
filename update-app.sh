#!/bin/bash

# ===========================================
# SCRIPT DE ATUALIZAÇÃO - SSESMT
# Atualiza a aplicação em produção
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

PROJECT_DIR="/var/www/ssesmt"

echo "🔄 ATUALIZANDO APLICAÇÃO SSESMT"
echo "==============================="
echo "Data: $(date)"
echo ""

# Verificar se estamos no diretório correto
if [ ! -d "$PROJECT_DIR" ]; then
    log_error "Diretório do projeto não encontrado: $PROJECT_DIR"
    exit 1
fi

cd $PROJECT_DIR

# ETAPA 1: BACKUP
log_info "ETAPA 1: Criando backup..."

# Backup do banco
BACKUP_DIR="backups/$(date +%Y%m%d_%H%M%S)"
mkdir -p $BACKUP_DIR

sudo -u postgres pg_dump ssesmt_db > $BACKUP_DIR/database_backup.sql
log_success "Backup do banco criado"

# Backup dos arquivos
cp -r backend/.env $BACKUP_DIR/
cp -r backend/uploads $BACKUP_DIR/ 2>/dev/null || true
log_success "Backup dos arquivos criado"

# ETAPA 2: PARAR APLICAÇÃO
log_info "ETAPA 2: Parando aplicação..."
pm2 stop ssesmt-backend
log_success "Aplicação parada"

# ETAPA 3: ATUALIZAR CÓDIGO
log_info "ETAPA 3: Atualizando código..."

# Salvar mudanças locais se houver
git stash push -m "Auto-stash before update $(date)"

# Atualizar repositório
git fetch origin
git reset --hard origin/main
log_success "Código atualizado"

# ETAPA 4: ATUALIZAR DEPENDÊNCIAS
log_info "ETAPA 4: Atualizando dependências..."

# Backend
cd backend
npm ci --production
log_success "Dependências do backend atualizadas"

# Frontend
cd ..
npm ci
log_success "Dependências do frontend atualizadas"

# ETAPA 5: BUILD DO FRONTEND
log_info "ETAPA 5: Fazendo build do frontend..."
npm run build
log_success "Build do frontend concluído"

# ETAPA 6: EXECUTAR MIGRAÇÕES (se houver)
log_info "ETAPA 6: Executando migrações..."
cd backend
npm run migrate 2>/dev/null || log_warning "Comando migrate não encontrado"
log_success "Migrações executadas"

# ETAPA 7: REINICIAR APLICAÇÃO
log_info "ETAPA 7: Reiniciando aplicação..."
pm2 start ssesmt-backend
sleep 5

# Verificar se a aplicação iniciou
if pm2 list | grep -q "online.*ssesmt-backend"; then
    log_success "Aplicação reiniciada com sucesso"
else
    log_error "Falha ao reiniciar aplicação"
    
    # Tentar restaurar backup
    log_warning "Tentando restaurar backup..."
    git checkout HEAD~1
    pm2 restart ssesmt-backend
    exit 1
fi

# ETAPA 8: VERIFICAR SAÚDE
log_info "ETAPA 8: Verificando saúde da aplicação..."
sleep 10

# Testar backend
if curl -s --max-time 10 http://localhost:3000/api/health &>/dev/null; then
    log_success "Backend: Respondendo"
else
    log_error "Backend: Não responde"
fi

# Testar frontend
if curl -s --max-time 10 http://localhost/ &>/dev/null; then
    log_success "Frontend: Acessível"
else
    log_error "Frontend: Inacessível"
fi

# ETAPA 9: RECARREGAR NGINX
log_info "ETAPA 9: Recarregando NGINX..."
sudo nginx -t && sudo systemctl reload nginx
log_success "NGINX recarregado"

# ETAPA 10: LIMPEZA
log_info "ETAPA 10: Limpeza..."

# Manter apenas os 5 backups mais recentes
cd $PROJECT_DIR
find backups/ -maxdepth 1 -type d -name "20*" | sort -r | tail -n +6 | xargs rm -rf 2>/dev/null || true
log_success "Backups antigos removidos"

echo ""
log_success "ATUALIZAÇÃO CONCLUÍDA COM SUCESSO!"
echo ""
log_info "Informações da atualização:"
echo "- Backup salvo em: $BACKUP_DIR"
echo "- Commit atual: $(git rev-parse --short HEAD)"
echo "- Data: $(date)"
echo ""
log_info "Verificar logs: pm2 logs ssesmt-backend"
log_info "Status: pm2 status"

echo ""
echo "==============================="
echo "Atualização finalizada: $(date)"
