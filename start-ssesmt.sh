#!/bin/bash

# ============================================================================
# SSESMT - Script de Inicialização Principal
# ============================================================================
# 
# Este é o script DEFINITIVO para iniciar o sistema SSESMT
# Garante ZERO conflitos de porta e máxima estabilidade
#
# SEMPRE use este script para iniciar o sistema!
# NUNCA inicie manualmente com npm run dev!
#
# Uso:
#   ./start-ssesmt.sh           # Iniciar sistema completo
#   ./start-ssesmt.sh --monitor # Iniciar com monitoramento
#   ./start-ssesmt.sh --clean   # Limpeza completa antes de iniciar
#   ./start-ssesmt.sh --help    # Mostrar ajuda
# ============================================================================

set -euo pipefail

# Configurações
readonly SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly PROCESS_MANAGER="$SCRIPT_DIR/scripts/process-manager.sh"
readonly HEALTH_MONITOR="$SCRIPT_DIR/scripts/health-monitor.sh"

# Cores
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'
readonly PURPLE='\033[0;35m'
readonly CYAN='\033[0;36m'
readonly NC='\033[0m'

# Banner do sistema
show_banner() {
    echo -e "${CYAN}"
    cat << 'EOF'
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║   ███████╗███████╗███████╗███████╗███╗   ███╗████████╗                      ║
║   ██╔════╝██╔════╝██╔════╝██╔════╝████╗ ████║╚══██╔══╝                      ║
║   ███████╗███████╗█████╗  ███████╗██╔████╔██║   ██║                         ║
║   ╚════██║╚════██║██╔══╝  ╚════██║██║╚██╔╝██║   ██║                         ║
║   ███████║███████║███████╗███████║██║ ╚═╝ ██║   ██║                         ║
║   ╚══════╝╚══════╝╚══════╝╚══════╝╚═╝     ╚═╝   ╚═╝                         ║
║                                                                              ║
║              Sistema de Segurança e Saúde no Trabalho                       ║
║                        Inicialização Robusta                                ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝
EOF
    echo -e "${NC}"
}

# Função de log
log() {
    local level="$1"
    shift
    local message="$*"
    local timestamp=$(date '+%H:%M:%S')
    
    case "$level" in
        "INFO") echo -e "${BLUE}[$timestamp] ℹ️  $message${NC}" ;;
        "SUCCESS") echo -e "${GREEN}[$timestamp] ✅ $message${NC}" ;;
        "WARNING") echo -e "${YELLOW}[$timestamp] ⚠️  $message${NC}" ;;
        "ERROR") echo -e "${RED}[$timestamp] ❌ $message${NC}" ;;
        "STEP") echo -e "${PURPLE}[$timestamp] 🔄 $message${NC}" ;;
    esac
}

# Função para verificar pré-requisitos
check_prerequisites() {
    log "STEP" "Verificando pré-requisitos do sistema..."
    
    # Verificar Node.js
    if ! command -v node >/dev/null 2>&1; then
        log "ERROR" "Node.js não encontrado. Instale Node.js antes de continuar."
        echo "Visite: https://nodejs.org/"
        exit 1
    fi
    
    local node_version
    node_version=$(node --version | sed 's/v//')
    log "SUCCESS" "Node.js encontrado: v$node_version"
    
    # Verificar npm
    if ! command -v npm >/dev/null 2>&1; then
        log "ERROR" "npm não encontrado. Instale npm antes de continuar."
        exit 1
    fi
    
    local npm_version
    npm_version=$(npm --version)
    log "SUCCESS" "npm encontrado: v$npm_version"
    
    # Verificar se estamos no diretório correto
    if [[ ! -f "package.json" ]] || [[ ! -d "backend" ]]; then
        log "ERROR" "Execute este script a partir da raiz do projeto SSESMT"
        exit 1
    fi
    
    log "SUCCESS" "Pré-requisitos verificados com sucesso"
}

# Função para verificar scripts de gerenciamento
check_management_scripts() {
    log "STEP" "Verificando scripts de gerenciamento..."
    
    if [[ ! -f "$PROCESS_MANAGER" ]]; then
        log "ERROR" "Process manager não encontrado: $PROCESS_MANAGER"
        log "INFO" "Execute: chmod +x scripts/*.sh"
        exit 1
    fi
    
    if [[ ! -x "$PROCESS_MANAGER" ]]; then
        log "WARNING" "Corrigindo permissões dos scripts..."
        chmod +x scripts/*.sh
    fi
    
    log "SUCCESS" "Scripts de gerenciamento verificados"
}

# Função para verificar dependências
check_dependencies() {
    log "STEP" "Verificando dependências..."
    
    # Verificar dependências do frontend
    if [[ ! -d "node_modules" ]]; then
        log "WARNING" "Dependências do frontend não encontradas. Instalando..."
        npm install
        log "SUCCESS" "Dependências do frontend instaladas"
    else
        log "SUCCESS" "Dependências do frontend OK"
    fi
    
    # Verificar dependências do backend
    if [[ ! -d "backend/node_modules" ]]; then
        log "WARNING" "Dependências do backend não encontradas. Instalando..."
        cd backend && npm install && cd ..
        log "SUCCESS" "Dependências do backend instaladas"
    else
        log "SUCCESS" "Dependências do backend OK"
    fi
}

# Função para verificar configurações
check_configurations() {
    log "STEP" "Verificando configurações..."
    
    # Verificar .env do frontend
    if [[ ! -f ".env" ]]; then
        log "WARNING" "Arquivo .env do frontend não encontrado"
        log "INFO" "Criando .env padrão..."
        cat > .env << 'EOF'
VITE_API_URL=http://localhost:5001
VITE_FRONTEND_URL=http://localhost:5173
EOF
        log "SUCCESS" "Arquivo .env criado"
    fi
    
    # Verificar .env do backend
    if [[ ! -f "backend/.env" ]]; then
        log "WARNING" "Arquivo .env do backend não encontrado"
        log "INFO" "Criando .env padrão do backend..."
        cat > backend/.env << 'EOF'
NODE_ENV=development
PORT=5001
CORS_ORIGIN=http://localhost:5173

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ssesmt
DB_USER=postgres
DB_PASSWORD=postgres

# JWT
JWT_SECRET=your-super-secret-jwt-key-here-change-in-production
JWT_EXPIRES_IN=24h

# Email (opcional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=
EMAIL_PASS=
EOF
        log "SUCCESS" "Arquivo .env do backend criado"
    fi
    
    # Verificar configuração de porta
    if grep -q "5174" backend/.env 2>/dev/null; then
        log "WARNING" "Configuração de porta incorreta detectada. Corrigindo..."
        sed -i.bak 's/5174/5173/g' backend/.env
        log "SUCCESS" "Configuração de porta corrigida"
    fi
    
    log "SUCCESS" "Configurações verificadas"
}

# Função para criar diretórios necessários
create_directories() {
    log "STEP" "Criando diretórios necessários..."
    
    local dirs=("logs" "pids" "backups")
    
    for dir in "${dirs[@]}"; do
        if [[ ! -d "$dir" ]]; then
            mkdir -p "$dir"
            log "SUCCESS" "Diretório criado: $dir"
        fi
    done
}

# Função para mostrar ajuda
show_help() {
    show_banner
    echo
    echo "🚀 SCRIPT DE INICIALIZAÇÃO DO SISTEMA SSESMT"
    echo
    echo "Este script garante inicialização robusta e livre de conflitos."
    echo
    echo "USO:"
    echo "  ./start-ssesmt.sh           Iniciar sistema completo"
    echo "  ./start-ssesmt.sh --monitor Iniciar com monitoramento automático"
    echo "  ./start-ssesmt.sh --clean   Limpeza completa antes de iniciar"
    echo "  ./start-ssesmt.sh --help    Mostrar esta ajuda"
    echo
    echo "RECURSOS:"
    echo "  ✅ Verificação automática de pré-requisitos"
    echo "  ✅ Instalação automática de dependências"
    echo "  ✅ Correção automática de configurações"
    echo "  ✅ Limpeza de processos órfãos"
    echo "  ✅ Verificação de saúde do sistema"
    echo "  ✅ Monitoramento opcional"
    echo
    echo "PORTAS UTILIZADAS:"
    echo "  🔌 Frontend: http://localhost:5173"
    echo "  🔌 Backend:  http://localhost:5001"
    echo
    echo "COMANDOS ÚTEIS:"
    echo "  ./scripts/process-manager.sh status    # Verificar status"
    echo "  ./scripts/process-manager.sh stop      # Parar sistema"
    echo "  ./scripts/health-monitor.sh report     # Relatório de saúde"
    echo
    echo "DOCUMENTAÇÃO:"
    echo "  📖 docs/OPERATIONAL_PROCEDURES.md     # Procedimentos operacionais"
    echo "  🔧 docs/TROUBLESHOOTING_GUIDE.md      # Guia de troubleshooting"
    echo
}

# Função principal de inicialização
start_system() {
    local enable_monitoring="${1:-false}"
    local clean_start="${2:-false}"
    
    show_banner
    
    log "INFO" "Iniciando Sistema SSESMT..."
    log "INFO" "Timestamp: $(date)"
    echo
    
    # Verificações iniciais
    check_prerequisites
    check_management_scripts
    check_dependencies
    check_configurations
    create_directories
    
    echo
    log "STEP" "Iniciando serviços do sistema..."
    
    # Limpeza se solicitada
    if [[ "$clean_start" == "true" ]]; then
        log "INFO" "Executando limpeza completa..."
        "$PROCESS_MANAGER" cleanup
    fi
    
    # Iniciar sistema principal
    if "$PROCESS_MANAGER" start; then
        log "SUCCESS" "Sistema iniciado com sucesso!"
    else
        log "ERROR" "Falha ao iniciar sistema"
        exit 1
    fi
    
    # Iniciar monitoramento se solicitado
    if [[ "$enable_monitoring" == "true" ]]; then
        log "INFO" "Iniciando monitoramento de saúde..."
        if "$HEALTH_MONITOR" start; then
            log "SUCCESS" "Monitoramento iniciado"
        else
            log "WARNING" "Falha ao iniciar monitoramento (sistema principal está funcionando)"
        fi
    fi
    
    echo
    echo "🎉 SISTEMA SSESMT INICIADO COM SUCESSO!"
    echo "═══════════════════════════════════════════════════════════"
    echo
    echo "🌐 URLs de Acesso:"
    echo "   Frontend: ${CYAN}http://localhost:5173${NC}"
    echo "   Backend:  ${CYAN}http://localhost:5001${NC}"
    echo
    echo "📊 Comandos Úteis:"
    echo "   Status:    ${YELLOW}./scripts/process-manager.sh status${NC}"
    echo "   Parar:     ${YELLOW}./scripts/process-manager.sh stop${NC}"
    echo "   Reiniciar: ${YELLOW}./scripts/process-manager.sh restart${NC}"
    echo "   Saúde:     ${YELLOW}./scripts/health-monitor.sh report${NC}"
    echo
    echo "📖 Documentação:"
    echo "   Procedimentos: ${BLUE}docs/OPERATIONAL_PROCEDURES.md${NC}"
    echo "   Troubleshoot:  ${BLUE}docs/TROUBLESHOOTING_GUIDE.md${NC}"
    echo
    echo "═══════════════════════════════════════════════════════════"
    
    if [[ "$enable_monitoring" == "true" ]]; then
        echo "🔍 Monitoramento ativo - verifique logs em: logs/health-monitor.log"
    else
        echo "💡 Para ativar monitoramento: ./start-ssesmt.sh --monitor"
    fi
    
    echo
    log "SUCCESS" "Sistema pronto para uso!"
}

# Função principal
main() {
    local enable_monitoring=false
    local clean_start=false
    
    # Processar argumentos
    while [[ $# -gt 0 ]]; do
        case $1 in
            --monitor|-m)
                enable_monitoring=true
                shift
                ;;
            --clean|-c)
                clean_start=true
                shift
                ;;
            --help|-h)
                show_help
                exit 0
                ;;
            *)
                log "ERROR" "Argumento desconhecido: $1"
                echo "Use --help para ver opções disponíveis"
                exit 1
                ;;
        esac
    done
    
    # Iniciar sistema
    start_system "$enable_monitoring" "$clean_start"
}

# Executar função principal
main "$@"
