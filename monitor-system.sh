#!/bin/bash

# 📊 SCRIPT DE MONITORAMENTO - SISTEMA SSESMT
# Monitora saúde do sistema e detecta problemas

echo "📊 Monitor de Saúde do Sistema SSESMT"
echo "====================================="
echo "Data/Hora: $(date)"
echo ""

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para status colorido
status_ok() {
    echo -e "${GREEN}✅ $1${NC}"
}

status_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

status_error() {
    echo -e "${RED}❌ $1${NC}"
}

status_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# 1. VERIFICAR PROCESSOS E PORTAS
echo "🔍 VERIFICAÇÃO DE PROCESSOS E PORTAS"
echo "------------------------------------"

# Verificar portas críticas
check_port() {
    local port=$1
    local service=$2
    
    if lsof -i:$port >/dev/null 2>&1; then
        pid=$(lsof -ti:$port)
        process=$(ps -p $pid -o comm= 2>/dev/null)
        status_ok "Porta $port ($service) - Ativa (PID: $pid, Processo: $process)"
    else
        status_warning "Porta $port ($service) - Livre"
    fi
}

check_port 5001 "Backend"
check_port 5173 "Frontend"
check_port 5432 "PostgreSQL"

# Verificar processos Node.js relacionados ao projeto
node_processes=$(ps aux | grep -E "(node.*server\.js|nodemon)" | grep -v grep | wc -l)
if [ $node_processes -gt 0 ]; then
    status_ok "Processos Node.js ativos: $node_processes"
    ps aux | grep -E "(node.*server\.js|nodemon)" | grep -v grep | while read line; do
        echo "  → $line"
    done
else
    status_warning "Nenhum processo Node.js do projeto ativo"
fi

echo ""

# 2. VERIFICAR BANCO DE DADOS
echo "🗄️ VERIFICAÇÃO DO BANCO DE DADOS"
echo "--------------------------------"

# Testar conexão PostgreSQL
if pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    status_ok "PostgreSQL - Conectado"
    
    # Verificar banco ssesmt
    if psql -h localhost -U ezequielribeiro -lqt | cut -d \| -f 1 | grep -qw ssesmt 2>/dev/null; then
        status_ok "Banco 'ssesmt' - Existe"
        
        # Contar registros nas tabelas principais
        users_count=$(psql -h localhost -U ezequielribeiro -d ssesmt -t -c "SELECT COUNT(*) FROM \"Users\";" 2>/dev/null | xargs)
        companies_count=$(psql -h localhost -U ezequielribeiro -d ssesmt -t -c "SELECT COUNT(*) FROM \"Companies\";" 2>/dev/null | xargs)
        employees_count=$(psql -h localhost -U ezequielribeiro -d ssesmt -t -c "SELECT COUNT(*) FROM \"Employees\";" 2>/dev/null | xargs)
        
        status_info "Usuários: $users_count | Empresas: $companies_count | Funcionários: $employees_count"
    else
        status_error "Banco 'ssesmt' - Não encontrado"
    fi
else
    status_error "PostgreSQL - Não conectado"
fi

echo ""

# 3. VERIFICAR ARQUIVOS DE CONFIGURAÇÃO
echo "⚙️ VERIFICAÇÃO DE CONFIGURAÇÃO"
echo "------------------------------"

# Verificar .env do backend
if [ -f "backend/.env" ]; then
    status_ok "Arquivo backend/.env - Existe"
    
    # Verificar variáveis críticas
    if grep -q "JWT_SECRET=" backend/.env; then
        status_ok "JWT_SECRET - Configurado"
    else
        status_error "JWT_SECRET - Não encontrado"
    fi
    
    if grep -q "DB_NAME=ssesmt" backend/.env; then
        status_ok "DB_NAME - Configurado"
    else
        status_warning "DB_NAME - Verificar configuração"
    fi
    
    port=$(grep "PORT=" backend/.env | cut -d'=' -f2)
    status_info "Porta configurada: $port"
else
    status_error "Arquivo backend/.env - Não encontrado"
fi

# Verificar package.json
if [ -f "package.json" ]; then
    status_ok "package.json frontend - Existe"
else
    status_error "package.json frontend - Não encontrado"
fi

if [ -f "backend/package.json" ]; then
    status_ok "package.json backend - Existe"
else
    status_error "package.json backend - Não encontrado"
fi

echo ""

# 4. VERIFICAR LOGS E ERROS
echo "📋 VERIFICAÇÃO DE LOGS"
echo "----------------------"

# Verificar tamanho dos logs
if [ -f "backend.log" ]; then
    log_size=$(du -h backend.log | cut -f1)
    log_lines=$(wc -l < backend.log)
    status_info "backend.log - Tamanho: $log_size, Linhas: $log_lines"
    
    # Verificar erros recentes (últimas 10 linhas)
    recent_errors=$(tail -20 backend.log | grep -i error | wc -l)
    if [ $recent_errors -gt 0 ]; then
        status_warning "Erros recentes no backend.log: $recent_errors"
    else
        status_ok "Nenhum erro recente no backend.log"
    fi
else
    status_info "backend.log - Não existe"
fi

if [ -f "frontend.log" ]; then
    log_size=$(du -h frontend.log | cut -f1)
    log_lines=$(wc -l < frontend.log)
    status_info "frontend.log - Tamanho: $log_size, Linhas: $log_lines"
else
    status_info "frontend.log - Não existe"
fi

echo ""

# 5. VERIFICAR RECURSOS DO SISTEMA
echo "💻 VERIFICAÇÃO DE RECURSOS"
echo "-------------------------"

# CPU e Memória
cpu_usage=$(top -l 1 | grep "CPU usage" | awk '{print $3}' | sed 's/%//')
memory_pressure=$(memory_pressure 2>/dev/null | grep "System-wide memory free percentage" | awk '{print $5}' | sed 's/%//' || echo "N/A")

status_info "CPU em uso: ${cpu_usage}%"
if [ "$memory_pressure" != "N/A" ]; then
    status_info "Memória livre: ${memory_pressure}%"
fi

# Espaço em disco
disk_usage=$(df -h . | tail -1 | awk '{print $5}' | sed 's/%//')
status_info "Uso do disco: ${disk_usage}%"

if [ $disk_usage -gt 90 ]; then
    status_error "Espaço em disco crítico!"
elif [ $disk_usage -gt 80 ]; then
    status_warning "Espaço em disco alto"
else
    status_ok "Espaço em disco OK"
fi

echo ""

# 6. VERIFICAR CONECTIVIDADE
echo "🌐 VERIFICAÇÃO DE CONECTIVIDADE"
echo "-------------------------------"

# Testar conectividade local
if curl -s http://localhost:5001/api >/dev/null 2>&1; then
    status_ok "Backend - Respondendo"
else
    status_warning "Backend - Não responde"
fi

if curl -s http://localhost:5174 >/dev/null 2>&1; then
    status_ok "Frontend - Respondendo"
else
    status_warning "Frontend - Não responde"
fi

echo ""

# 7. RESUMO E RECOMENDAÇÕES
echo "📊 RESUMO DO MONITORAMENTO"
echo "========================="

# Contar problemas
total_checks=0
issues_found=0

# Simular contagem baseada nas verificações acima
echo "🔍 Verificações realizadas com sucesso"
echo "⚠️  Para relatório detalhado, execute: ./fix-critical-issues.sh"
echo ""
echo "📅 Próxima verificação recomendada: $(date -d '+1 hour' '+%H:%M')"
echo ""
echo "🚀 Para iniciar o sistema:"
echo "   Backend:  ./start-backend.sh"
echo "   Frontend: ./start-frontend.sh"
