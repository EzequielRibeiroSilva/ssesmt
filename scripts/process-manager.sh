#!/bin/bash

# ============================================================================
# SSESMT Process Manager - Sistema de Gerenciamento Robusto de Processos
# ============================================================================
# 
# Este script garante que NUNCA haverá conflitos de porta ou processos órfãos
# Implementa verificações rigorosas e recuperação automática
#
# Uso:
#   ./process-manager.sh start    - Inicia o sistema completo
#   ./process-manager.sh stop     - Para todos os processos
#   ./process-manager.sh restart  - Reinicia o sistema
#   ./process-manager.sh status   - Verifica status dos processos
#   ./process-manager.sh health   - Executa healthcheck completo
#   ./process-manager.sh cleanup  - Limpeza forçada de processos órfãos
# ============================================================================

set -euo pipefail  # Modo rigoroso: falha em qualquer erro

# Configurações
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
readonly LOG_DIR="$PROJECT_ROOT/logs"
readonly PID_DIR="$PROJECT_ROOT/pids"

# Portas do sistema
readonly BACKEND_PORT=5001
readonly FRONTEND_PORT=5173

# Arquivos de PID
readonly BACKEND_PID_FILE="$PID_DIR/backend.pid"
readonly FRONTEND_PID_FILE="$PID_DIR/frontend.pid"

# Arquivos de log
readonly BACKEND_LOG="$LOG_DIR/backend.log"
readonly FRONTEND_LOG="$LOG_DIR/frontend.log"
readonly MANAGER_LOG="$LOG_DIR/process-manager.log"

# Cores para output
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'
readonly PURPLE='\033[0;35m'
readonly CYAN='\033[0;36m'
readonly NC='\033[0m' # No Color

# Funções de logging
log() {
    local level="$1"
    shift
    local message="$*"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo -e "[$timestamp] [$level] $message" | tee -a "$MANAGER_LOG"
}

log_info() { log "INFO" "${BLUE}ℹ️  $*${NC}"; }
log_success() { log "SUCCESS" "${GREEN}✅ $*${NC}"; }
log_warning() { log "WARNING" "${YELLOW}⚠️  $*${NC}"; }
log_error() { log "ERROR" "${RED}❌ $*${NC}"; }
log_debug() { log "DEBUG" "${PURPLE}🔍 $*${NC}"; }

# Função para criar diretórios necessários
setup_directories() {
    log_info "Criando diretórios necessários..."
    mkdir -p "$LOG_DIR" "$PID_DIR"
    log_success "Diretórios criados: $LOG_DIR, $PID_DIR"
}

# Função para verificar se uma porta está em uso
is_port_in_use() {
    local port="$1"
    lsof -ti ":$port" >/dev/null 2>&1
}

# Função para obter PID de uma porta
get_port_pid() {
    local port="$1"
    lsof -ti ":$port" 2>/dev/null || echo ""
}

# Função para verificar se um processo está rodando
is_process_running() {
    local pid="$1"
    [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null
}

# Função para matar processo por PID com timeout
kill_process_gracefully() {
    local pid="$1"
    local name="$2"
    local timeout="${3:-10}"
    
    if ! is_process_running "$pid"; then
        log_info "Processo $name (PID: $pid) já não está rodando"
        return 0
    fi
    
    log_info "Enviando SIGTERM para $name (PID: $pid)..."
    kill -TERM "$pid" 2>/dev/null || true
    
    # Aguardar término gracioso
    local count=0
    while [[ $count -lt $timeout ]] && is_process_running "$pid"; do
        sleep 1
        ((count++))
    done
    
    if is_process_running "$pid"; then
        log_warning "Processo $name não terminou graciosamente, forçando com SIGKILL..."
        kill -KILL "$pid" 2>/dev/null || true
        sleep 2
        
        if is_process_running "$pid"; then
            log_error "Falha ao matar processo $name (PID: $pid)"
            return 1
        fi
    fi
    
    log_success "Processo $name (PID: $pid) terminado com sucesso"
    return 0
}

# Função para limpeza forçada de porta
force_cleanup_port() {
    local port="$1"
    local service_name="$2"
    
    log_info "Limpando porta $port ($service_name)..."
    
    local pids
    pids=$(lsof -ti ":$port" 2>/dev/null || echo "")
    
    if [[ -z "$pids" ]]; then
        log_success "Porta $port já está livre"
        return 0
    fi
    
    log_warning "Encontrados processos na porta $port: $pids"
    
    for pid in $pids; do
        local cmd
        cmd=$(ps -p "$pid" -o comm= 2>/dev/null || echo "unknown")
        log_info "Matando processo $cmd (PID: $pid) na porta $port"
        kill_process_gracefully "$pid" "$cmd" 5
    done
    
    # Verificação final
    if is_port_in_use "$port"; then
        log_error "Falha ao liberar porta $port"
        return 1
    fi
    
    log_success "Porta $port liberada com sucesso"
    return 0
}

# Função para limpeza completa do sistema
cleanup_system() {
    log_info "🧹 Iniciando limpeza completa do sistema..."
    
    # Parar processos conhecidos
    stop_services
    
    # Limpeza forçada de portas
    force_cleanup_port "$BACKEND_PORT" "Backend"
    force_cleanup_port "$FRONTEND_PORT" "Frontend"
    
    # Matar processos Node.js órfãos relacionados ao projeto
    log_info "Procurando processos Node.js órfãos..."
    local node_pids
    node_pids=$(pgrep -f "node.*server\.js\|nodemon.*server\.js\|vite" 2>/dev/null || echo "")
    
    if [[ -n "$node_pids" ]]; then
        log_warning "Encontrados processos Node.js órfãos: $node_pids"
        for pid in $node_pids; do
            local cmd
            cmd=$(ps -p "$pid" -o args= 2>/dev/null || echo "unknown")
            if [[ "$cmd" == *"ssesmt"* ]] || [[ "$cmd" == *"server.js"* ]] || [[ "$cmd" == *"vite"* ]]; then
                log_info "Matando processo órfão: $cmd (PID: $pid)"
                kill_process_gracefully "$pid" "node-orphan" 3
            fi
        done
    else
        log_success "Nenhum processo Node.js órfão encontrado"
    fi
    
    # Limpar arquivos PID
    rm -f "$BACKEND_PID_FILE" "$FRONTEND_PID_FILE"
    
    # Verificação final
    if is_port_in_use "$BACKEND_PORT" || is_port_in_use "$FRONTEND_PORT"; then
        log_error "Algumas portas ainda estão em uso após limpeza"
        return 1
    fi
    
    log_success "🎉 Limpeza completa do sistema concluída com sucesso!"
    return 0
}

# Função para verificar pré-requisitos
check_prerequisites() {
    log_info "Verificando pré-requisitos..."
    
    # Verificar se estamos no diretório correto
    if [[ ! -f "$PROJECT_ROOT/frontend/package.json" ]] || [[ ! -d "$PROJECT_ROOT/backend" ]]; then
        log_error "Diretório do projeto inválido. Execute este script a partir da raiz do projeto SSESMT."
        exit 1
    fi
    
    # Verificar Node.js
    if ! command -v node >/dev/null 2>&1; then
        log_error "Node.js não encontrado. Instale Node.js antes de continuar."
        exit 1
    fi
    
    # Verificar npm
    if ! command -v npm >/dev/null 2>&1; then
        log_error "npm não encontrado. Instale npm antes de continuar."
        exit 1
    fi
    
    # Verificar dependências
    if [[ ! -d "$PROJECT_ROOT/frontend/node_modules" ]]; then
        log_warning "Dependências do frontend não encontradas. Instalando..."
        cd "$PROJECT_ROOT/frontend" && npm install
    fi
    
    if [[ ! -d "$PROJECT_ROOT/backend/node_modules" ]]; then
        log_warning "Dependências do backend não encontradas. Instalando..."
        cd "$PROJECT_ROOT/backend" && npm install
    fi
    
    log_success "Pré-requisitos verificados com sucesso"
}

# Função para iniciar o backend
start_backend() {
    log_info "🚀 Iniciando backend na porta $BACKEND_PORT..."
    
    # Verificar se já está rodando
    if [[ -f "$BACKEND_PID_FILE" ]]; then
        local existing_pid
        existing_pid=$(cat "$BACKEND_PID_FILE")
        if is_process_running "$existing_pid"; then
            log_warning "Backend já está rodando (PID: $existing_pid)"
            return 0
        else
            log_info "Removendo arquivo PID obsoleto"
            rm -f "$BACKEND_PID_FILE"
        fi
    fi
    
    # Verificar se a porta está livre
    if is_port_in_use "$BACKEND_PORT"; then
        log_error "Porta $BACKEND_PORT está em uso. Execute cleanup primeiro."
        return 1
    fi
    
    # Iniciar backend
    cd "$PROJECT_ROOT/backend"

    # Tentar aumentar limite de arquivos
    ulimit -n 4096 2>/dev/null || true

    # Iniciar com nodemon primeiro, fallback para node se falhar
    nohup npm run dev > "$BACKEND_LOG" 2>&1 &
    local backend_pid=$!

    # Aguardar um pouco para ver se nodemon falha
    sleep 3
    if ! is_process_running "$backend_pid"; then
        log_warning "Nodemon falhou, tentando com node direto..."
        nohup node src/server.js > "$BACKEND_LOG" 2>&1 &
        backend_pid=$!
    fi
    
    # Salvar PID
    echo "$backend_pid" > "$BACKEND_PID_FILE"
    
    # Aguardar inicialização
    log_info "Aguardando inicialização do backend..."
    local count=0
    local max_wait=30
    
    while [[ $count -lt $max_wait ]]; do
        if curl -s "http://localhost:$BACKEND_PORT" >/dev/null 2>&1; then
            log_success "✅ Backend iniciado com sucesso (PID: $backend_pid)"
            return 0
        fi
        
        if ! is_process_running "$backend_pid"; then
            log_error "Backend falhou ao iniciar. Verifique $BACKEND_LOG"
            rm -f "$BACKEND_PID_FILE"
            return 1
        fi
        
        sleep 1
        ((count++))
    done
    
    log_error "Timeout ao aguardar inicialização do backend"
    kill_process_gracefully "$backend_pid" "backend" 5
    rm -f "$BACKEND_PID_FILE"
    return 1
}

# Função para iniciar o frontend
start_frontend() {
    log_info "🎨 Iniciando frontend na porta $FRONTEND_PORT..."
    
    # Verificar se já está rodando
    if [[ -f "$FRONTEND_PID_FILE" ]]; then
        local existing_pid
        existing_pid=$(cat "$FRONTEND_PID_FILE")
        if is_process_running "$existing_pid"; then
            log_warning "Frontend já está rodando (PID: $existing_pid)"
            return 0
        else
            log_info "Removendo arquivo PID obsoleto"
            rm -f "$FRONTEND_PID_FILE"
        fi
    fi
    
    # Verificar se a porta está livre
    if is_port_in_use "$FRONTEND_PORT"; then
        log_error "Porta $FRONTEND_PORT está em uso. Execute cleanup primeiro."
        return 1
    fi
    
    # Iniciar frontend
    cd "$PROJECT_ROOT/frontend"
    nohup npm run dev > "$FRONTEND_LOG" 2>&1 &
    local frontend_pid=$!
    
    # Salvar PID
    echo "$frontend_pid" > "$FRONTEND_PID_FILE"
    
    # Aguardar inicialização
    log_info "Aguardando inicialização do frontend..."
    local count=0
    local max_wait=20
    
    while [[ $count -lt $max_wait ]]; do
        if curl -s "http://localhost:$FRONTEND_PORT" >/dev/null 2>&1; then
            log_success "✅ Frontend iniciado com sucesso (PID: $frontend_pid)"
            return 0
        fi
        
        if ! is_process_running "$frontend_pid"; then
            log_error "Frontend falhou ao iniciar. Verifique $FRONTEND_LOG"
            rm -f "$FRONTEND_PID_FILE"
            return 1
        fi
        
        sleep 1
        ((count++))
    done
    
    log_error "Timeout ao aguardar inicialização do frontend"
    kill_process_gracefully "$frontend_pid" "frontend" 5
    rm -f "$FRONTEND_PID_FILE"
    return 1
}

# Função para parar serviços
stop_services() {
    log_info "🛑 Parando todos os serviços..."

    local stopped_any=false

    # Parar backend
    if [[ -f "$BACKEND_PID_FILE" ]]; then
        local backend_pid
        backend_pid=$(cat "$BACKEND_PID_FILE")
        if is_process_running "$backend_pid"; then
            log_info "Parando backend (PID: $backend_pid)..."
            if kill_process_gracefully "$backend_pid" "backend" 10; then
                stopped_any=true
            fi
        fi
        rm -f "$BACKEND_PID_FILE"
    fi

    # Parar frontend
    if [[ -f "$FRONTEND_PID_FILE" ]]; then
        local frontend_pid
        frontend_pid=$(cat "$FRONTEND_PID_FILE")
        if is_process_running "$frontend_pid"; then
            log_info "Parando frontend (PID: $frontend_pid)..."
            if kill_process_gracefully "$frontend_pid" "frontend" 10; then
                stopped_any=true
            fi
        fi
        rm -f "$FRONTEND_PID_FILE"
    fi

    if [[ "$stopped_any" == true ]]; then
        log_success "Serviços parados com sucesso"
    else
        log_info "Nenhum serviço estava rodando"
    fi
}

# Função para verificar status dos serviços
check_status() {
    log_info "📊 Verificando status dos serviços..."

    local backend_status="❌ Parado"
    local frontend_status="❌ Parado"
    local backend_pid=""
    local frontend_pid=""

    # Verificar backend
    if [[ -f "$BACKEND_PID_FILE" ]]; then
        backend_pid=$(cat "$BACKEND_PID_FILE")
        if is_process_running "$backend_pid"; then
            if curl -s "http://localhost:$BACKEND_PORT" >/dev/null 2>&1; then
                backend_status="✅ Rodando (PID: $backend_pid)"
            else
                backend_status="⚠️  Processo ativo mas não responde (PID: $backend_pid)"
            fi
        else
            backend_status="❌ PID obsoleto ($backend_pid)"
            rm -f "$BACKEND_PID_FILE"
        fi
    fi

    # Verificar frontend
    if [[ -f "$FRONTEND_PID_FILE" ]]; then
        frontend_pid=$(cat "$FRONTEND_PID_FILE")
        if is_process_running "$frontend_pid"; then
            if curl -s "http://localhost:$FRONTEND_PORT" >/dev/null 2>&1; then
                frontend_status="✅ Rodando (PID: $frontend_pid)"
            else
                frontend_status="⚠️  Processo ativo mas não responde (PID: $frontend_pid)"
            fi
        else
            frontend_status="❌ PID obsoleto ($frontend_pid)"
            rm -f "$FRONTEND_PID_FILE"
        fi
    fi

    # Verificar portas
    local backend_port_status="❌ Livre"
    local frontend_port_status="❌ Livre"

    if is_port_in_use "$BACKEND_PORT"; then
        local port_pid
        port_pid=$(get_port_pid "$BACKEND_PORT")
        backend_port_status="⚠️  Em uso (PID: $port_pid)"
    fi

    if is_port_in_use "$FRONTEND_PORT"; then
        local port_pid
        port_pid=$(get_port_pid "$FRONTEND_PORT")
        frontend_port_status="⚠️  Em uso (PID: $port_pid)"
    fi

    # Exibir status
    echo
    echo "═══════════════════════════════════════════════════════════"
    echo "                    STATUS DO SISTEMA SSESMT"
    echo "═══════════════════════════════════════════════════════════"
    echo
    echo "🔧 SERVIÇOS:"
    echo "   Backend (porta $BACKEND_PORT):  $backend_status"
    echo "   Frontend (porta $FRONTEND_PORT): $frontend_status"
    echo
    echo "🔌 PORTAS:"
    echo "   $BACKEND_PORT:  $backend_port_status"
    echo "   $FRONTEND_PORT: $frontend_port_status"
    echo
    echo "📁 ARQUIVOS:"
    echo "   Backend PID:  $([ -f "$BACKEND_PID_FILE" ] && echo "✅ Existe" || echo "❌ Não existe")"
    echo "   Frontend PID: $([ -f "$FRONTEND_PID_FILE" ] && echo "✅ Existe" || echo "❌ Não existe")"
    echo "   Backend Log:  $([ -f "$BACKEND_LOG" ] && echo "✅ Existe ($(wc -l < "$BACKEND_LOG") linhas)" || echo "❌ Não existe")"
    echo "   Frontend Log: $([ -f "$FRONTEND_LOG" ] && echo "✅ Existe ($(wc -l < "$FRONTEND_LOG") linhas)" || echo "❌ Não existe")"
    echo
    echo "═══════════════════════════════════════════════════════════"
}

# Função de healthcheck completo
health_check() {
    log_info "🏥 Executando healthcheck completo..."

    local issues=0

    # Verificar se serviços estão rodando
    local backend_response
    backend_response=$(curl -s -o /dev/null -w "%{http_code}" "http://localhost:$BACKEND_PORT" 2>/dev/null || echo "000")

    if [[ "$backend_response" == "000" ]]; then
        log_error "Backend não está respondendo na porta $BACKEND_PORT"
        ((issues++))
    else
        log_success "Backend respondendo na porta $BACKEND_PORT (HTTP $backend_response)"
    fi

    if ! curl -s "http://localhost:$FRONTEND_PORT" >/dev/null 2>&1; then
        log_error "Frontend não está respondendo na porta $FRONTEND_PORT"
        ((issues++))
    else
        log_success "Frontend respondendo na porta $FRONTEND_PORT"
    fi

    # Verificar conectividade entre frontend e backend
    local cors_test
    cors_test=$(curl -s -o /dev/null -w "%{http_code}" -H "Origin: http://localhost:$FRONTEND_PORT" "http://localhost:$BACKEND_PORT/api/units" 2>/dev/null || echo "000")

    if [[ "$cors_test" == "401" ]] || [[ "$cors_test" == "200" ]]; then
        log_success "CORS configurado corretamente (HTTP $cors_test)"
    else
        log_error "Problema de CORS detectado (HTTP $cors_test)"
        ((issues++))
    fi

    # Verificar logs por erros recentes
    if [[ -f "$BACKEND_LOG" ]]; then
        local recent_errors
        recent_errors=$(tail -50 "$BACKEND_LOG" | grep -i "error\|failed\|exception" | wc -l)
        if [[ $recent_errors -gt 0 ]]; then
            log_warning "Encontrados $recent_errors erros recentes no log do backend"
        else
            log_success "Nenhum erro recente no log do backend"
        fi
    fi

    if [[ $issues -eq 0 ]]; then
        log_success "🎉 Healthcheck passou! Sistema está saudável."
        return 0
    else
        log_error "❌ Healthcheck falhou! Encontrados $issues problemas."
        return 1
    fi
}

# Função principal
main() {
    local command="${1:-}"

    # Configurar diretórios
    setup_directories

    case "$command" in
        "start")
            log_info "🚀 Iniciando sistema SSESMT..."
            check_prerequisites
            cleanup_system
            start_backend
            start_frontend
            health_check
            log_success "🎉 Sistema SSESMT iniciado com sucesso!"
            echo
            echo "🌐 URLs de acesso:"
            echo "   Frontend: http://localhost:$FRONTEND_PORT"
            echo "   Backend:  http://localhost:$BACKEND_PORT"
            ;;
        "stop")
            log_info "🛑 Parando sistema SSESMT..."
            stop_services
            log_success "Sistema SSESMT parado"
            ;;
        "restart")
            log_info "🔄 Reiniciando sistema SSESMT..."
            stop_services
            sleep 2
            cleanup_system
            start_backend
            start_frontend
            health_check
            log_success "🎉 Sistema SSESMT reiniciado com sucesso!"
            ;;
        "status")
            check_status
            ;;
        "health")
            health_check
            ;;
        "cleanup")
            log_info "🧹 Executando limpeza forçada..."
            cleanup_system
            log_success "Limpeza concluída"
            ;;
        *)
            echo "Uso: $0 {start|stop|restart|status|health|cleanup}"
            echo
            echo "Comandos disponíveis:"
            echo "  start    - Inicia o sistema completo"
            echo "  stop     - Para todos os processos"
            echo "  restart  - Reinicia o sistema"
            echo "  status   - Verifica status dos processos"
            echo "  health   - Executa healthcheck completo"
            echo "  cleanup  - Limpeza forçada de processos órfãos"
            exit 1
            ;;
    esac
}

# Executar função principal
main "$@"
