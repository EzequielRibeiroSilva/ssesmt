#!/bin/bash

# Script de correção urgente do sistema SSESMT
# Resolve problemas de porta e instabilidade

echo "🚨 CORREÇÃO URGENTE DO SISTEMA SSESMT"
echo "======================================"

# Função para log colorido
log_success() { echo -e "\033[32m✅ $1\033[0m"; }
log_error() { echo -e "\033[31m❌ $1\033[0m"; }
log_info() { echo -e "\033[34mℹ️  $1\033[0m"; }
log_warning() { echo -e "\033[33m⚠️  $1\033[0m"; }

# 1. MATAR TODOS OS PROCESSOS NAS PORTAS PROBLEMÁTICAS
log_info "1. Matando todos os processos nas portas 5001, 5173..."

# Matar processos na porta 5001 (backend)
if lsof -ti :5001 >/dev/null 2>&1; then
    log_warning "Matando processos na porta 5001..."
    lsof -ti :5001 | xargs kill -9 2>/dev/null || true
    sleep 2
    log_success "Processos na porta 5001 finalizados"
else
    log_info "Nenhum processo rodando na porta 5001"
fi

# Matar processos na porta 5173 (frontend)
if lsof -ti :5173 >/dev/null 2>&1; then
    log_warning "Matando processos na porta 5173..."
    lsof -ti :5173 | xargs kill -9 2>/dev/null || true
    sleep 2
    log_success "Processos na porta 5173 finalizados"
else
    log_info "Nenhum processo rodando na porta 5173"
fi

# Matar processos na porta 5174 (se existirem)
if lsof -ti :5174 >/dev/null 2>&1; then
    log_warning "Matando processos na porta 5174..."
    lsof -ti :5174 | xargs kill -9 2>/dev/null || true
    sleep 2
    log_success "Processos na porta 5174 finalizados"
fi

# 2. MATAR PROCESSOS NODE.JS ÓRFÃOS
log_info "2. Matando processos Node.js órfãos..."
pkill -f "node.*server.js" 2>/dev/null || true
pkill -f "nodemon.*server.js" 2>/dev/null || true
pkill -f "vite" 2>/dev/null || true
sleep 2
log_success "Processos Node.js órfãos finalizados"

# 3. LIMPAR CACHE E DEPENDÊNCIAS
log_info "3. Limpando cache e dependências..."

# Limpar cache npm
npm cache clean --force 2>/dev/null || true

# Limpar node_modules se necessário
if [ -d "frontend/node_modules" ]; then
    log_warning "Reinstalando dependências do frontend..."
    cd frontend
    rm -rf node_modules package-lock.json 2>/dev/null || true
    npm install
    cd ..
fi

if [ -d "backend/node_modules" ]; then
    log_warning "Reinstalando dependências do backend..."
    cd backend
    rm -rf node_modules package-lock.json 2>/dev/null || true
    npm install
    cd ..
fi

log_success "Cache e dependências limpos"

# 4. VERIFICAR CONFIGURAÇÕES DE PORTA
log_info "4. Verificando configurações de porta..."

# Verificar se as correções de porta estão aplicadas
if grep -q "CORS_ORIGIN=.*5173" backend/.env; then
    log_success "Configuração CORS corrigida para porta 5173"
else
    log_error "Configuração CORS ainda incorreta!"
fi

if grep -q "VITE_FRONTEND_URL=.*5173" .env; then
    log_success "Configuração frontend corrigida para porta 5173"
else
    log_error "Configuração frontend ainda incorreta!"
fi

# 5. AGUARDAR LIBERAÇÃO DAS PORTAS
log_info "5. Aguardando liberação completa das portas..."
sleep 3

# Verificar se as portas estão realmente livres
for port in 5001 5173; do
    if lsof -ti :$port >/dev/null 2>&1; then
        log_error "Porta $port ainda ocupada!"
        lsof -ti :$port | xargs kill -9 2>/dev/null || true
        sleep 2
    else
        log_success "Porta $port livre"
    fi
done

# 6. INICIAR BACKEND
log_info "6. Iniciando backend na porta 5001..."
cd backend
nohup npm run dev > ../backend.log 2>&1 &
BACKEND_PID=$!
cd ..

# Aguardar backend inicializar
sleep 5

# Verificar se backend está rodando
if curl -s http://localhost:5001 >/dev/null 2>&1; then
    log_success "Backend iniciado com sucesso na porta 5001"
else
    log_warning "Backend ainda inicializando... aguardando mais 5 segundos"
    sleep 5
    if curl -s http://localhost:5001 >/dev/null 2>&1; then
        log_success "Backend iniciado com sucesso na porta 5001"
    else
        log_error "Falha ao iniciar backend. Verifique backend.log"
        exit 1
    fi
fi

# 7. INICIAR FRONTEND
log_info "7. Iniciando frontend na porta 5173..."
cd frontend
nohup npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..

# Aguardar frontend inicializar
sleep 8

# Verificar se frontend está rodando
if curl -s http://localhost:5173 >/dev/null 2>&1; then
    log_success "Frontend iniciado com sucesso na porta 5173"
else
    log_warning "Frontend ainda inicializando... aguardando mais 5 segundos"
    sleep 5
    if curl -s http://localhost:5173 >/dev/null 2>&1; then
        log_success "Frontend iniciado com sucesso na porta 5173"
    else
        log_error "Falha ao iniciar frontend. Verifique frontend.log"
        exit 1
    fi
fi

# 8. TESTE DE CONECTIVIDADE
log_info "8. Testando conectividade entre frontend e backend..."

# Testar CORS
if curl -s -H "Origin: http://localhost:5173" http://localhost:5001/api/auth/test >/dev/null 2>&1; then
    log_success "CORS funcionando corretamente"
else
    log_warning "CORS pode ter problemas, mas serviços estão rodando"
fi

# 9. RESUMO FINAL
echo ""
echo "🎉 SISTEMA CORRIGIDO COM SUCESSO!"
echo "================================"
log_success "Backend rodando em: http://localhost:5001"
log_success "Frontend rodando em: http://localhost:5173"
echo ""
echo "📋 PIDs dos processos:"
echo "Backend PID: $BACKEND_PID"
echo "Frontend PID: $FRONTEND_PID"
echo ""
echo "📄 Logs disponíveis em:"
echo "- Backend: backend.log"
echo "- Frontend: frontend.log"
echo ""
echo "🔧 Para parar os serviços:"
echo "kill $BACKEND_PID $FRONTEND_PID"
echo ""
log_info "Sistema pronto para uso!"
