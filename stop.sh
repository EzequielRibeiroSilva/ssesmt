#!/bin/bash

# ============================================================================
# SSESMT - Script para Parar o Sistema
# ============================================================================
# 
# Script para parar todos os processos do sistema SSESMT
# Uso: ./stop.sh
# ============================================================================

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

log "INFO" "Parando Sistema SSESMT..."

# Parar processos pelos PIDs salvos
if [[ -f "pids/backend.pid" ]]; then
    BACKEND_PID=$(cat pids/backend.pid)
    if kill -0 $BACKEND_PID 2>/dev/null; then
        kill $BACKEND_PID
        log "SUCCESS" "Backend parado (PID: $BACKEND_PID)"
    else
        log "WARNING" "Backend já estava parado"
    fi
    rm -f pids/backend.pid
fi

if [[ -f "pids/frontend.pid" ]]; then
    FRONTEND_PID=$(cat pids/frontend.pid)
    if kill -0 $FRONTEND_PID 2>/dev/null; then
        kill $FRONTEND_PID
        log "SUCCESS" "Frontend parado (PID: $FRONTEND_PID)"
    else
        log "WARNING" "Frontend já estava parado"
    fi
    rm -f pids/frontend.pid
fi

# Parar processos por porta (backup)
log "INFO" "Verificando processos nas portas 5001 e 5173..."

# Parar processo na porta 5001 (backend)
BACKEND_PORT_PID=$(lsof -ti:5001 2>/dev/null || true)
if [[ -n "$BACKEND_PORT_PID" ]]; then
    kill $BACKEND_PORT_PID 2>/dev/null || true
    log "SUCCESS" "Processo na porta 5001 parado"
fi

# Parar processo na porta 5173 (frontend)
FRONTEND_PORT_PID=$(lsof -ti:5173 2>/dev/null || true)
if [[ -n "$FRONTEND_PORT_PID" ]]; then
    kill $FRONTEND_PORT_PID 2>/dev/null || true
    log "SUCCESS" "Processo na porta 5173 parado"
fi

# Parar processos nodemon
NODEMON_PIDS=$(pgrep -f "nodemon" 2>/dev/null || true)
if [[ -n "$NODEMON_PIDS" ]]; then
    echo $NODEMON_PIDS | xargs kill 2>/dev/null || true
    log "SUCCESS" "Processos nodemon parados"
fi

# Parar processos vite
VITE_PIDS=$(pgrep -f "vite" 2>/dev/null || true)
if [[ -n "$VITE_PIDS" ]]; then
    echo $VITE_PIDS | xargs kill 2>/dev/null || true
    log "SUCCESS" "Processos vite parados"
fi

# Limpar arquivos PID
rm -f pids/*.pid 2>/dev/null || true

log "SUCCESS" "Sistema SSESMT parado completamente!"
echo
echo "Para iniciar novamente, execute: ./start.sh"
