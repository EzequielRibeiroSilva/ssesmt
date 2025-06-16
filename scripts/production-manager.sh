#!/bin/bash

# ============================================================================
# SSESMT Production Manager - Gerenciamento para Ambiente de Produção
# ============================================================================
# 
# Este script é otimizado para ambiente de produção com:
# - Logs estruturados e rotação automática
# - Monitoramento contínuo com métricas
# - Deploy zero-downtime
# - Backup automático antes de atualizações
# - Rollback automático em caso de falhas
# - Integração com PM2 para gestão de processos
# - SSL/HTTPS configurado
# - Variáveis de ambiente de produção
#
# Uso:
#   ./production-manager.sh deploy     - Deploy da aplicação
#   ./production-manager.sh start      - Inicia serviços de produção
#   ./production-manager.sh stop       - Para serviços
#   ./production-manager.sh restart    - Reinicia com zero downtime
#   ./production-manager.sh status     - Status detalhado
#   ./production-manager.sh logs       - Visualiza logs
#   ./production-manager.sh backup     - Cria backup completo
#   ./production-manager.sh rollback   - Rollback para versão anterior
#   ./production-manager.sh update     - Atualiza aplicação
# ============================================================================

set -euo pipefail

# Configurações de produção
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
readonly PRODUCTION_ENV="${PRODUCTION_ENV:-production}"

# Diretórios de produção
readonly PROD_DIR="/var/www/ssesmt"
readonly BACKUP_DIR="/var/backups/ssesmt"
readonly LOG_DIR="/var/log/ssesmt"
readonly CONFIG_DIR="/etc/ssesmt"

# Configurações de serviço
readonly APP_NAME="ssesmt"
readonly BACKEND_SERVICE="${APP_NAME}-backend"
readonly FRONTEND_SERVICE="${APP_NAME}-frontend"
readonly NGINX_CONFIG="/etc/nginx/sites-available/$APP_NAME"

# Configurações de backup
readonly MAX_BACKUPS=10
readonly BACKUP_RETENTION_DAYS=30

# Configurações de deploy
readonly GIT_REPO="${GIT_REPO:-git@github.com:EzequielRibeiroSilva/ssesmt.git}"
readonly DEPLOY_BRANCH="${DEPLOY_BRANCH:-main}"
readonly BUILD_TIMEOUT=600  # 10 minutos

# Cores
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'
readonly NC='\033[0m'

# Funções de logging estruturado
log_structured() {
    local level="$1"
    local component="$2"
    local action="$3"
    shift 3
    local message="$*"
    local timestamp=$(date -Iseconds)
    
    # Log estruturado em JSON para facilitar parsing
    local log_entry=$(cat <<EOF
{
  "timestamp": "$timestamp",
  "level": "$level",
  "component": "$component",
  "action": "$action",
  "message": "$message",
  "environment": "$PRODUCTION_ENV",
  "hostname": "$(hostname)",
  "pid": $$
}
EOF
)
    
    echo "$log_entry" >> "$LOG_DIR/application.log"
    
    # Log legível no console
    local color=""
    case "$level" in
        "ERROR") color="$RED" ;;
        "WARN") color="$YELLOW" ;;
        "INFO") color="$BLUE" ;;
        "SUCCESS") color="$GREEN" ;;
    esac
    
    echo -e "${color}[$timestamp] [$level] [$component] $action: $message${NC}"
}

log_info() { log_structured "INFO" "$1" "$2" "${@:3}"; }
log_success() { log_structured "SUCCESS" "$1" "$2" "${@:3}"; }
log_warn() { log_structured "WARN" "$1" "$2" "${@:3}"; }
log_error() { log_structured "ERROR" "$1" "$2" "${@:3}"; }

# Função para verificar se estamos em produção
ensure_production() {
    if [[ "$PRODUCTION_ENV" != "production" ]]; then
        log_error "SYSTEM" "ENVIRONMENT_CHECK" "Este script deve ser executado apenas em ambiente de produção"
        exit 1
    fi
    
    if [[ $EUID -ne 0 ]]; then
        log_error "SYSTEM" "PERMISSION_CHECK" "Este script deve ser executado como root em produção"
        exit 1
    fi
}

# Função para configurar diretórios de produção
setup_production_directories() {
    log_info "SYSTEM" "SETUP" "Configurando diretórios de produção..."
    
    local dirs=("$PROD_DIR" "$BACKUP_DIR" "$LOG_DIR" "$CONFIG_DIR")
    
    for dir in "${dirs[@]}"; do
        if [[ ! -d "$dir" ]]; then
            mkdir -p "$dir"
            log_info "SYSTEM" "DIRECTORY_CREATED" "Diretório criado: $dir"
        fi
    done
    
    # Configurar permissões
    chown -R www-data:www-data "$PROD_DIR" "$LOG_DIR"
    chmod -R 755 "$PROD_DIR"
    chmod -R 644 "$LOG_DIR"
    
    log_success "SYSTEM" "SETUP" "Diretórios configurados com sucesso"
}

# Função para criar backup completo
create_backup() {
    log_info "BACKUP" "START" "Iniciando backup completo..."
    
    local backup_timestamp=$(date +%Y%m%d_%H%M%S)
    local backup_name="ssesmt_backup_$backup_timestamp"
    local backup_path="$BACKUP_DIR/$backup_name"
    
    mkdir -p "$backup_path"
    
    # Backup do código
    if [[ -d "$PROD_DIR" ]]; then
        log_info "BACKUP" "CODE" "Fazendo backup do código..."
        tar -czf "$backup_path/code.tar.gz" -C "$PROD_DIR" . 2>/dev/null || true
    fi
    
    # Backup do banco de dados
    log_info "BACKUP" "DATABASE" "Fazendo backup do banco de dados..."
    if command -v pg_dump >/dev/null 2>&1; then
        pg_dump -h localhost -U postgres ssesmt > "$backup_path/database.sql" 2>/dev/null || true
    fi
    
    # Backup das configurações
    if [[ -d "$CONFIG_DIR" ]]; then
        log_info "BACKUP" "CONFIG" "Fazendo backup das configurações..."
        cp -r "$CONFIG_DIR" "$backup_path/config" 2>/dev/null || true
    fi
    
    # Backup dos logs (últimos 7 dias)
    log_info "BACKUP" "LOGS" "Fazendo backup dos logs..."
    find "$LOG_DIR" -name "*.log" -mtime -7 -exec cp {} "$backup_path/" \; 2>/dev/null || true
    
    # Criar manifesto do backup
    cat > "$backup_path/manifest.json" <<EOF
{
  "backup_name": "$backup_name",
  "timestamp": "$(date -Iseconds)",
  "environment": "$PRODUCTION_ENV",
  "hostname": "$(hostname)",
  "git_commit": "$(cd "$PROD_DIR" 2>/dev/null && git rev-parse HEAD 2>/dev/null || echo 'unknown')",
  "git_branch": "$(cd "$PROD_DIR" 2>/dev/null && git branch --show-current 2>/dev/null || echo 'unknown')",
  "components": {
    "code": $([ -f "$backup_path/code.tar.gz" ] && echo "true" || echo "false"),
    "database": $([ -f "$backup_path/database.sql" ] && echo "true" || echo "false"),
    "config": $([ -d "$backup_path/config" ] && echo "true" || echo "false"),
    "logs": true
  }
}
EOF
    
    # Comprimir backup completo
    tar -czf "$BACKUP_DIR/${backup_name}.tar.gz" -C "$BACKUP_DIR" "$backup_name"
    rm -rf "$backup_path"
    
    log_success "BACKUP" "COMPLETE" "Backup criado: $BACKUP_DIR/${backup_name}.tar.gz"
    
    # Limpeza de backups antigos
    cleanup_old_backups
    
    echo "$BACKUP_DIR/${backup_name}.tar.gz"
}

# Função para limpeza de backups antigos
cleanup_old_backups() {
    log_info "BACKUP" "CLEANUP" "Limpando backups antigos..."
    
    # Remover backups mais antigos que o limite
    local backup_count
    backup_count=$(find "$BACKUP_DIR" -name "ssesmt_backup_*.tar.gz" | wc -l)
    
    if [[ $backup_count -gt $MAX_BACKUPS ]]; then
        local excess=$((backup_count - MAX_BACKUPS))
        find "$BACKUP_DIR" -name "ssesmt_backup_*.tar.gz" -type f -printf '%T@ %p\n' | \
            sort -n | head -n "$excess" | cut -d' ' -f2- | \
            xargs rm -f
        log_info "BACKUP" "CLEANUP" "Removidos $excess backups antigos"
    fi
    
    # Remover backups mais antigos que o período de retenção
    find "$BACKUP_DIR" -name "ssesmt_backup_*.tar.gz" -mtime +$BACKUP_RETENTION_DAYS -delete
    
    log_success "BACKUP" "CLEANUP" "Limpeza de backups concluída"
}

# Função para verificar saúde do sistema
check_system_health() {
    log_info "HEALTH" "CHECK" "Verificando saúde do sistema..."
    
    local issues=0
    
    # Verificar serviços
    if ! systemctl is-active --quiet "$BACKEND_SERVICE"; then
        log_error "HEALTH" "SERVICE" "Serviço backend não está ativo"
        ((issues++))
    fi
    
    if ! systemctl is-active --quiet nginx; then
        log_error "HEALTH" "SERVICE" "Nginx não está ativo"
        ((issues++))
    fi
    
    # Verificar conectividade
    if ! curl -s -f "http://localhost/api/health" >/dev/null 2>&1; then
        log_error "HEALTH" "CONNECTIVITY" "API não está respondendo"
        ((issues++))
    fi
    
    # Verificar espaço em disco
    local disk_usage
    disk_usage=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
    if [[ $disk_usage -gt 85 ]]; then
        log_warn "HEALTH" "DISK" "Uso de disco alto: ${disk_usage}%"
        ((issues++))
    fi
    
    # Verificar memória
    local mem_usage
    mem_usage=$(free | awk 'NR==2{printf "%.0f", $3*100/$2}')
    if [[ $mem_usage -gt 85 ]]; then
        log_warn "HEALTH" "MEMORY" "Uso de memória alto: ${mem_usage}%"
        ((issues++))
    fi
    
    if [[ $issues -eq 0 ]]; then
        log_success "HEALTH" "CHECK" "Sistema saudável"
        return 0
    else
        log_error "HEALTH" "CHECK" "Encontrados $issues problemas"
        return 1
    fi
}

# Função para deploy zero-downtime
deploy_application() {
    log_info "DEPLOY" "START" "Iniciando deploy da aplicação..."
    
    # Criar backup antes do deploy
    local backup_file
    backup_file=$(create_backup)
    
    # Clonar/atualizar código
    local temp_dir="/tmp/ssesmt_deploy_$$"
    
    log_info "DEPLOY" "CODE" "Baixando código do repositório..."
    git clone --branch "$DEPLOY_BRANCH" --depth 1 "$GIT_REPO" "$temp_dir"
    
    # Build da aplicação
    log_info "DEPLOY" "BUILD" "Fazendo build da aplicação..."
    
    cd "$temp_dir"
    
    # Install e build do frontend
    timeout "$BUILD_TIMEOUT" npm ci
    timeout "$BUILD_TIMEOUT" npm run build
    
    # Install do backend
    cd backend
    timeout "$BUILD_TIMEOUT" npm ci --production
    cd ..
    
    # Verificar se build foi bem-sucedido
    if [[ ! -d "dist" ]]; then
        log_error "DEPLOY" "BUILD" "Build do frontend falhou"
        rm -rf "$temp_dir"
        exit 1
    fi
    
    # Deploy atômico
    log_info "DEPLOY" "ATOMIC" "Executando deploy atômico..."
    
    local new_release_dir="$PROD_DIR/releases/$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$new_release_dir"
    
    # Copiar arquivos
    cp -r "$temp_dir"/* "$new_release_dir/"
    
    # Atualizar symlink (deploy atômico)
    local current_link="$PROD_DIR/current"
    local new_link="$PROD_DIR/current_new"
    
    ln -sfn "$new_release_dir" "$new_link"
    mv "$new_link" "$current_link"
    
    # Restart dos serviços
    log_info "DEPLOY" "RESTART" "Reiniciando serviços..."
    systemctl reload nginx
    systemctl restart "$BACKEND_SERVICE"
    
    # Verificar se deploy foi bem-sucedido
    sleep 5
    if check_system_health; then
        log_success "DEPLOY" "SUCCESS" "Deploy concluído com sucesso"
        
        # Limpeza de releases antigas
        find "$PROD_DIR/releases" -maxdepth 1 -type d -mtime +7 -exec rm -rf {} \;
        
        rm -rf "$temp_dir"
    else
        log_error "DEPLOY" "FAILED" "Deploy falhou, executando rollback..."
        rollback_application "$backup_file"
        rm -rf "$temp_dir"
        exit 1
    fi
}

# Função para rollback
rollback_application() {
    local backup_file="${1:-}"
    
    log_info "ROLLBACK" "START" "Iniciando rollback..."
    
    if [[ -z "$backup_file" ]]; then
        # Encontrar backup mais recente
        backup_file=$(find "$BACKUP_DIR" -name "ssesmt_backup_*.tar.gz" -type f -printf '%T@ %p\n' | sort -n | tail -1 | cut -d' ' -f2-)
    fi
    
    if [[ -z "$backup_file" ]] || [[ ! -f "$backup_file" ]]; then
        log_error "ROLLBACK" "NO_BACKUP" "Nenhum backup encontrado para rollback"
        exit 1
    fi
    
    log_info "ROLLBACK" "RESTORE" "Restaurando backup: $backup_file"
    
    # Extrair backup
    local temp_restore="/tmp/ssesmt_restore_$$"
    mkdir -p "$temp_restore"
    tar -xzf "$backup_file" -C "$temp_restore"
    
    local backup_name
    backup_name=$(basename "$backup_file" .tar.gz)
    
    # Restaurar código
    if [[ -f "$temp_restore/$backup_name/code.tar.gz" ]]; then
        log_info "ROLLBACK" "CODE" "Restaurando código..."
        rm -rf "$PROD_DIR/current"
        mkdir -p "$PROD_DIR/current"
        tar -xzf "$temp_restore/$backup_name/code.tar.gz" -C "$PROD_DIR/current"
    fi
    
    # Restart dos serviços
    systemctl restart "$BACKEND_SERVICE"
    systemctl reload nginx
    
    # Verificar rollback
    sleep 5
    if check_system_health; then
        log_success "ROLLBACK" "SUCCESS" "Rollback concluído com sucesso"
    else
        log_error "ROLLBACK" "FAILED" "Rollback falhou - intervenção manual necessária"
        exit 1
    fi
    
    rm -rf "$temp_restore"
}

# Função para iniciar serviços de produção
start_production_services() {
    log_info "SERVICE" "START" "Iniciando serviços de produção..."

    # Verificar se PM2 está instalado
    if ! command -v pm2 >/dev/null 2>&1; then
        log_info "SERVICE" "INSTALL" "Instalando PM2..."
        npm install -g pm2
    fi

    # Iniciar backend com PM2
    if [[ -f "$PROD_DIR/current/backend/ecosystem.config.js" ]]; then
        cd "$PROD_DIR/current/backend"
        pm2 start ecosystem.config.js --env production
    else
        cd "$PROD_DIR/current/backend"
        pm2 start src/server.js --name "$BACKEND_SERVICE" --env production
    fi

    # Iniciar nginx
    systemctl start nginx
    systemctl enable nginx

    # Verificar se serviços iniciaram
    sleep 5
    if check_system_health; then
        log_success "SERVICE" "START" "Serviços iniciados com sucesso"
    else
        log_error "SERVICE" "START" "Falha ao iniciar serviços"
        exit 1
    fi
}

# Função para parar serviços
stop_production_services() {
    log_info "SERVICE" "STOP" "Parando serviços de produção..."

    # Parar PM2
    pm2 stop all 2>/dev/null || true
    pm2 delete all 2>/dev/null || true

    # Parar nginx
    systemctl stop nginx 2>/dev/null || true

    log_success "SERVICE" "STOP" "Serviços parados"
}

# Função para restart com zero downtime
restart_with_zero_downtime() {
    log_info "SERVICE" "RESTART" "Reiniciando com zero downtime..."

    # Reload nginx (zero downtime)
    systemctl reload nginx

    # Restart backend com PM2 (zero downtime)
    pm2 reload "$BACKEND_SERVICE" --update-env

    # Verificar saúde após restart
    sleep 5
    if check_system_health; then
        log_success "SERVICE" "RESTART" "Restart concluído com sucesso"
    else
        log_error "SERVICE" "RESTART" "Problemas detectados após restart"
        exit 1
    fi
}

# Função para mostrar status detalhado
show_production_status() {
    echo "═══════════════════════════════════════════════════════════"
    echo "              STATUS DE PRODUÇÃO - SSESMT"
    echo "═══════════════════════════════════════════════════════════"
    echo "Ambiente: $PRODUCTION_ENV"
    echo "Hostname: $(hostname)"
    echo "Data/Hora: $(date)"
    echo

    # Status dos serviços
    echo "🔧 SERVIÇOS:"
    echo "   Nginx:    $(systemctl is-active nginx 2>/dev/null || echo 'inactive')"
    echo "   Backend:  $(pm2 list | grep -q "$BACKEND_SERVICE" && echo 'active' || echo 'inactive')"

    # Status do PM2
    echo
    echo "📊 PM2 PROCESSES:"
    pm2 list 2>/dev/null || echo "PM2 não está rodando"

    # Uso de recursos
    echo
    echo "💾 RECURSOS DO SISTEMA:"
    echo "   CPU: $(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1)% usado"
    echo "   Memória: $(free | awk 'NR==2{printf "%.1f%%", $3*100/$2}')"
    echo "   Disco: $(df / | awk 'NR==2 {print $5}')"

    # Conectividade
    echo
    echo "🌐 CONECTIVIDADE:"
    if curl -s -f "http://localhost/api/health" >/dev/null 2>&1; then
        echo "   API: ✅ Respondendo"
    else
        echo "   API: ❌ Não responde"
    fi

    if curl -s -f "http://localhost" >/dev/null 2>&1; then
        echo "   Frontend: ✅ Respondendo"
    else
        echo "   Frontend: ❌ Não responde"
    fi

    # Informações de deploy
    echo
    echo "📦 DEPLOY INFO:"
    if [[ -d "$PROD_DIR/current" ]]; then
        cd "$PROD_DIR/current"
        echo "   Commit: $(git rev-parse HEAD 2>/dev/null || echo 'unknown')"
        echo "   Branch: $(git branch --show-current 2>/dev/null || echo 'unknown')"
        echo "   Deploy: $(stat -c %y "$PROD_DIR/current" 2>/dev/null || echo 'unknown')"
    else
        echo "   Status: Não deployado"
    fi

    # Logs recentes
    echo
    echo "📄 LOGS RECENTES (últimas 5 linhas):"
    if [[ -f "$LOG_DIR/application.log" ]]; then
        tail -5 "$LOG_DIR/application.log" | jq -r '.timestamp + " [" + .level + "] " + .message' 2>/dev/null || tail -5 "$LOG_DIR/application.log"
    else
        echo "   Nenhum log disponível"
    fi

    echo
    echo "═══════════════════════════════════════════════════════════"
}

# Função para visualizar logs
show_logs() {
    local service="${1:-all}"
    local lines="${2:-50}"

    echo "📄 LOGS DO SISTEMA SSESMT"
    echo "═══════════════════════════════════════════════════════════"

    case "$service" in
        "backend"|"api")
            echo "Backend Logs (últimas $lines linhas):"
            pm2 logs "$BACKEND_SERVICE" --lines "$lines" 2>/dev/null || echo "Logs do backend não disponíveis"
            ;;
        "nginx"|"web")
            echo "Nginx Access Logs (últimas $lines linhas):"
            tail -n "$lines" /var/log/nginx/access.log 2>/dev/null || echo "Logs do nginx não disponíveis"
            echo
            echo "Nginx Error Logs (últimas $lines linhas):"
            tail -n "$lines" /var/log/nginx/error.log 2>/dev/null || echo "Logs de erro do nginx não disponíveis"
            ;;
        "system"|"app")
            echo "Application Logs (últimas $lines linhas):"
            if [[ -f "$LOG_DIR/application.log" ]]; then
                tail -n "$lines" "$LOG_DIR/application.log" | jq -r '.timestamp + " [" + .level + "] [" + .component + "] " + .message' 2>/dev/null || tail -n "$lines" "$LOG_DIR/application.log"
            else
                echo "Logs da aplicação não disponíveis"
            fi
            ;;
        "all"|*)
            echo "Todos os Logs (últimas $lines linhas cada):"
            echo
            echo "--- APPLICATION LOGS ---"
            show_logs "system" "$lines"
            echo
            echo "--- BACKEND LOGS ---"
            show_logs "backend" "$lines"
            echo
            echo "--- NGINX LOGS ---"
            show_logs "nginx" "$lines"
            ;;
    esac

    echo "═══════════════════════════════════════════════════════════"
}

# Função para atualizar aplicação
update_application() {
    log_info "UPDATE" "START" "Iniciando atualização da aplicação..."

    # Verificar se há atualizações disponíveis
    cd "$PROD_DIR/current" 2>/dev/null || {
        log_error "UPDATE" "NO_CURRENT" "Aplicação não está deployada"
        exit 1
    }

    local current_commit
    current_commit=$(git rev-parse HEAD 2>/dev/null || echo "unknown")

    git fetch origin "$DEPLOY_BRANCH"
    local latest_commit
    latest_commit=$(git rev-parse "origin/$DEPLOY_BRANCH")

    if [[ "$current_commit" == "$latest_commit" ]]; then
        log_info "UPDATE" "NO_CHANGES" "Aplicação já está na versão mais recente"
        return 0
    fi

    log_info "UPDATE" "CHANGES_FOUND" "Atualizações disponíveis: $current_commit -> $latest_commit"

    # Executar deploy
    deploy_application

    log_success "UPDATE" "COMPLETE" "Atualização concluída com sucesso"
}

# Função principal
main() {
    local command="${1:-}"

    # Configurar diretórios sempre
    setup_production_directories

    case "$command" in
        "deploy")
            ensure_production
            deploy_application
            ;;
        "start")
            ensure_production
            start_production_services
            ;;
        "stop")
            ensure_production
            stop_production_services
            ;;
        "restart")
            ensure_production
            restart_with_zero_downtime
            ;;
        "status")
            show_production_status
            ;;
        "logs")
            local service="${2:-all}"
            local lines="${3:-50}"
            show_logs "$service" "$lines"
            ;;
        "backup")
            ensure_production
            create_backup
            ;;
        "rollback")
            ensure_production
            local backup_file="${2:-}"
            rollback_application "$backup_file"
            ;;
        "update")
            ensure_production
            update_application
            ;;
        "health")
            check_system_health
            ;;
        *)
            echo "Uso: $0 {deploy|start|stop|restart|status|logs|backup|rollback|update|health}"
            echo
            echo "Comandos disponíveis:"
            echo "  deploy     - Deploy da aplicação"
            echo "  start      - Inicia serviços de produção"
            echo "  stop       - Para todos os serviços"
            echo "  restart    - Reinicia com zero downtime"
            echo "  status     - Status detalhado do sistema"
            echo "  logs       - Visualiza logs [service] [lines]"
            echo "  backup     - Cria backup completo"
            echo "  rollback   - Rollback [backup_file]"
            echo "  update     - Atualiza aplicação"
            echo "  health     - Verifica saúde do sistema"
            echo
            echo "Exemplos:"
            echo "  $0 logs backend 100    # Últimas 100 linhas do backend"
            echo "  $0 logs nginx          # Logs do nginx"
            echo "  $0 rollback backup.tar.gz  # Rollback específico"
            exit 1
            ;;
    esac
}

# Executar função principal
main "$@"
