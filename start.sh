#!/bin/bash

# ============================================================================
# SSESMT - Script de Inicialização Simples
# ============================================================================
# 
# Script simplificado para iniciar o sistema SSESMT
# Uso: ./start.sh
# ============================================================================

# set -e

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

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
    esac
}

# Banner
echo -e "${BLUE}"
echo "╔══════════════════════════════════════════════════════════════════════════════╗"
echo "║                                                                              ║"
echo "║   ███████╗███████╗███████╗███████╗███╗   ███╗████████╗                      ║"
echo "║   ██╔════╝██╔════╝██╔════╝██╔════╝████╗ ████║╚══██╔══╝                      ║"
echo "║   ███████╗███████╗█████╗  ███████╗██╔████╔██║   ██║                         ║"
echo "║   ╚════██║╚════██║██╔══╝  ╚════██║██║╚██╔╝██║   ██║                         ║"
echo "║   ███████║███████║███████╗███████║██║ ╚═╝ ██║   ██║                         ║"
echo "║   ╚══════╝╚══════╝╚══════╝╚══════╝╚═╝     ╚═╝   ╚═╝                         ║"
echo "║                                                                              ║"
echo "║              Sistema de Segurança e Saúde no Trabalho                       ║"
echo "║                        Inicialização Rápida                                 ║"
echo "║                                                                              ║"
echo "╚══════════════════════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

log "INFO" "Iniciando Sistema SSESMT..."

# Verificar se estamos no diretório correto
if [[ ! -f "backend/package.json" ]] || [[ ! -f "frontend/package.json" ]]; then
    log "ERROR" "Execute este script a partir da raiz do projeto SSESMT"
    exit 1
fi

# Verificar Node.js
if ! command -v node >/dev/null 2>&1; then
    log "ERROR" "Node.js não encontrado. Instale Node.js antes de continuar."
    exit 1
fi

log "SUCCESS" "Node.js encontrado: $(node --version)"

# Verificar dependências do backend
if [[ ! -d "backend/node_modules" ]]; then
    log "WARNING" "Instalando dependências do backend..."
    cd backend && npm install && cd ..
    log "SUCCESS" "Dependências do backend instaladas"
fi

# Verificar dependências do frontend
if [[ ! -d "frontend/node_modules" ]]; then
    log "WARNING" "Instalando dependências do frontend..."
    cd frontend && npm install && cd ..
    log "SUCCESS" "Dependências do frontend instaladas"
fi

# Criar diretórios necessários
mkdir -p logs pids backups

log "INFO" "Iniciando backend na porta 5001..."
cd backend
npm run dev > ../logs/backend.log 2>&1 &
BACKEND_PID=$!
cd ..
echo $BACKEND_PID > pids/backend.pid

# Aguardar backend inicializar
sleep 3

log "INFO" "Iniciando frontend na porta 5173..."
cd frontend
npm run dev > ../logs/frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..
echo $FRONTEND_PID > pids/frontend.pid

# Aguardar frontend inicializar
sleep 2

echo
echo "🎉 SISTEMA SSESMT INICIADO COM SUCESSO!"
echo "═══════════════════════════════════════════════════════════"
echo
echo "🌐 URLs de Acesso:"
echo -e "   Frontend: ${GREEN}http://localhost:5173${NC}"
echo -e "   Backend:  ${GREEN}http://localhost:5001${NC}"
echo
echo "📊 Comandos Úteis:"
echo -e "   Parar sistema: ${YELLOW}./stop.sh${NC}"
echo -e "   Ver logs backend: ${YELLOW}tail -f logs/backend.log${NC}"
echo -e "   Ver logs frontend: ${YELLOW}tail -f logs/frontend.log${NC}"
echo
echo "📖 Credenciais de Acesso:"
echo -e "   Email: ${YELLOW}behringer@example.com${NC}"
echo -e "   Senha: ${YELLOW}123456${NC}"
echo
echo "═══════════════════════════════════════════════════════════"
echo
log "SUCCESS" "Sistema pronto para uso!"
echo
echo "Pressione Ctrl+C para parar o sistema ou execute ./stop.sh"

# Aguardar sinal de interrupção
trap 'echo; log "INFO" "Parando sistema..."; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; rm -f pids/*.pid; log "SUCCESS" "Sistema parado!"; exit 0' INT

# Manter script rodando
while true; do
    sleep 1
done
