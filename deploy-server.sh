#!/bin/bash

# Script de Deploy Automático - SSESMT
# Executa no servidor para fazer deploy automático

set -e  # Para execução em caso de erro

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configurações
PROJECT_DIR="/var/www/ssesmt"
BACKUP_DIR="/var/backups/ssesmt"
LOG_FILE="/var/log/ssesmt-deploy.log"

# Função para log
log() {
    echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ERROR:${NC} $1" | tee -a "$LOG_FILE"
}

warning() {
    echo -e "${YELLOW}[$(date '+%Y-%m-%d %H:%M:%S')] WARNING:${NC} $1" | tee -a "$LOG_FILE"
}

info() {
    echo -e "${BLUE}[$(date '+%Y-%m-%d %H:%M:%S')] INFO:${NC} $1" | tee -a "$LOG_FILE"
}

# Função para criar backup
create_backup() {
    log "Criando backup antes do deploy..."
    
    # Criar diretório de backup se não existir
    mkdir -p "$BACKUP_DIR"
    
    # Backup do código
    BACKUP_NAME="backup_$(date +%Y%m%d_%H%M%S)"
    tar -czf "$BACKUP_DIR/${BACKUP_NAME}_code.tar.gz" -C "$PROJECT_DIR" . 2>/dev/null || warning "Erro ao criar backup do código"
    
    # Backup do banco de dados
    pg_dump -U ssesmt_user -h localhost ssesmt > "$BACKUP_DIR/${BACKUP_NAME}_database.sql" 2>/dev/null || warning "Erro ao criar backup do banco"
    
    log "Backup criado: $BACKUP_NAME"
}

# Função para verificar serviços
check_services() {
    log "Verificando status dos serviços..."
    
    # Verificar PostgreSQL
    if ! systemctl is-active --quiet postgresql; then
        error "PostgreSQL não está rodando"
        return 1
    fi
    
    # Verificar Redis
    if ! systemctl is-active --quiet redis-server; then
        error "Redis não está rodando"
        return 1
    fi
    
    # Verificar Nginx
    if ! systemctl is-active --quiet nginx; then
        error "Nginx não está rodando"
        return 1
    fi
    
    log "Todos os serviços estão rodando"
}

# Função para atualizar código
update_code() {
    log "Atualizando código do repositório..."
    
    cd "$PROJECT_DIR"
    
    # Fazer stash de mudanças locais se houver
    git stash push -m "Auto-stash before deploy $(date)" 2>/dev/null || true
    
    # Fazer pull do repositório
    git pull origin main || {
        error "Erro ao fazer pull do repositório"
        return 1
    }
    
    log "Código atualizado com sucesso"
}

# Função para atualizar dependências do backend
update_backend() {
    log "Atualizando dependências do backend..."
    
    cd "$PROJECT_DIR/backend"
    
    # Instalar/atualizar dependências
    npm ci --production || {
        error "Erro ao instalar dependências do backend"
        return 1
    }
    
    log "Dependências do backend atualizadas"
}

# Função para fazer build do frontend
build_frontend() {
    log "Fazendo build do frontend..."
    
    cd "$PROJECT_DIR/frontend"
    
    # Instalar dependências
    npm ci || {
        error "Erro ao instalar dependências do frontend"
        return 1
    }
    
    # Fazer build
    npm run build || {
        error "Erro ao fazer build do frontend"
        return 1
    }
    
    log "Build do frontend concluído"
}

# Função para reiniciar serviços
restart_services() {
    log "Reiniciando serviços..."
    
    # Reiniciar backend via PM2
    pm2 restart ssesmt-backend || {
        error "Erro ao reiniciar backend"
        return 1
    }
    
    # Recarregar Nginx
    nginx -t && nginx -s reload || {
        error "Erro ao recarregar Nginx"
        return 1
    }
    
    log "Serviços reiniciados com sucesso"
}

# Função para verificar saúde da aplicação
health_check() {
    log "Verificando saúde da aplicação..."
    
    # Aguardar um pouco para os serviços iniciarem
    sleep 5
    
    # Verificar se o backend está respondendo
    if curl -s http://localhost:5002/ | grep -q "success"; then
        log "Backend está respondendo"
    else
        error "Backend não está respondendo"
        return 1
    fi
    
    # Verificar se o frontend está sendo servido
    if curl -f -s http://localhost/ > /dev/null; then
        log "Frontend está sendo servido"
    else
        error "Frontend não está sendo servido"
        return 1
    fi
    
    log "Aplicação está saudável"
}

# Função para limpeza
cleanup() {
    log "Executando limpeza..."
    
    # Limpar logs antigos do PM2
    pm2 flush
    
    # Limpar node_modules antigos se necessário
    find "$PROJECT_DIR" -name "node_modules" -type d -mtime +30 -exec rm -rf {} + 2>/dev/null || true
    
    # Manter apenas os últimos 10 backups
    cd "$BACKUP_DIR" 2>/dev/null && ls -t backup_*_code.tar.gz 2>/dev/null | tail -n +11 | xargs rm -f 2>/dev/null || true
    cd "$BACKUP_DIR" 2>/dev/null && ls -t backup_*_database.sql 2>/dev/null | tail -n +11 | xargs rm -f 2>/dev/null || true
    
    log "Limpeza concluída"
}

# Função principal de deploy
deploy() {
    log "=== INICIANDO DEPLOY AUTOMÁTICO ==="
    
    # Verificar se estamos no diretório correto
    if [ ! -d "$PROJECT_DIR" ]; then
        error "Diretório do projeto não encontrado: $PROJECT_DIR"
        exit 1
    fi
    
    # Executar etapas do deploy
    create_backup || exit 1
    check_services || exit 1
    update_code || exit 1
    update_backend || exit 1
    build_frontend || exit 1
    restart_services || exit 1
    health_check || exit 1
    cleanup
    
    log "=== DEPLOY CONCLUÍDO COM SUCESSO ==="
    log "Frontend: https://app.ssesmt.com.br/"
    log "API: https://app.ssesmt.com.br/api/"
}

# Função para rollback
rollback() {
    log "=== INICIANDO ROLLBACK ==="
    
    # Encontrar o backup mais recente
    LATEST_BACKUP=$(ls -t "$BACKUP_DIR"/backup_*_code.tar.gz 2>/dev/null | head -n 1)
    
    if [ -z "$LATEST_BACKUP" ]; then
        error "Nenhum backup encontrado para rollback"
        exit 1
    fi
    
    BACKUP_NAME=$(basename "$LATEST_BACKUP" _code.tar.gz)
    
    log "Fazendo rollback para: $BACKUP_NAME"
    
    # Parar serviços
    pm2 stop ssesmt-backend
    
    # Restaurar código
    cd "$PROJECT_DIR"
    tar -xzf "$LATEST_BACKUP" || {
        error "Erro ao restaurar backup do código"
        exit 1
    }
    
    # Restaurar banco se existir
    if [ -f "$BACKUP_DIR/${BACKUP_NAME}_database.sql" ]; then
        psql -U ssesmt_user -h localhost -d ssesmt < "$BACKUP_DIR/${BACKUP_NAME}_database.sql" || {
            warning "Erro ao restaurar backup do banco"
        }
    fi
    
    # Reiniciar serviços
    restart_services || exit 1
    health_check || exit 1
    
    log "=== ROLLBACK CONCLUÍDO ==="
}

# Função para mostrar status
status() {
    log "=== STATUS DO SISTEMA ==="
    
    echo -e "\n${BLUE}Serviços:${NC}"
    systemctl is-active postgresql && echo "✅ PostgreSQL" || echo "❌ PostgreSQL"
    systemctl is-active redis-server && echo "✅ Redis" || echo "❌ Redis"
    systemctl is-active nginx && echo "✅ Nginx" || echo "❌ Nginx"
    
    echo -e "\n${BLUE}PM2:${NC}"
    pm2 status
    
    echo -e "\n${BLUE}Últimos logs:${NC}"
    tail -n 5 "$LOG_FILE" 2>/dev/null || echo "Nenhum log encontrado"
}

# Menu principal
case "${1:-deploy}" in
    "deploy")
        deploy
        ;;
    "rollback")
        rollback
        ;;
    "status")
        status
        ;;
    "backup")
        create_backup
        ;;
    "health")
        health_check
        ;;
    *)
        echo "Uso: $0 {deploy|rollback|status|backup|health}"
        echo ""
        echo "Comandos:"
        echo "  deploy   - Executa deploy completo"
        echo "  rollback - Volta para o backup mais recente"
        echo "  status   - Mostra status dos serviços"
        echo "  backup   - Cria backup manual"
        echo "  health   - Verifica saúde da aplicação"
        exit 1
        ;;
esac
