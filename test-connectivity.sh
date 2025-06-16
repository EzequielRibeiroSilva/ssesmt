#!/bin/bash

# 🔍 TESTE DE CONECTIVIDADE - SISTEMA SSESMT
# Verifica se frontend e backend estão se comunicando corretamente

echo "🔍 TESTE DE CONECTIVIDADE SSESMT"
echo "================================"
echo ""

# Cores para output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Função para status colorido
test_ok() {
    echo -e "${GREEN}✅ $1${NC}"
}

test_error() {
    echo -e "${RED}❌ $1${NC}"
}

test_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

echo "1. VERIFICANDO BACKEND (porta 5001)..."
echo "--------------------------------------"

# Testar se backend está rodando
if curl -s http://localhost:5001/api >/dev/null 2>&1; then
    test_ok "Backend está respondendo na porta 5001"
else
    test_error "Backend não está respondendo na porta 5001"
    exit 1
fi

# Testar rota de login
echo ""
echo "2. TESTANDO ROTA DE LOGIN..."
echo "----------------------------"

login_response=$(curl -s -X POST http://localhost:5001/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"behringer@example.com","password":"123456"}')

if echo "$login_response" | grep -q "success.*true"; then
    test_ok "Login funcionando corretamente"
    echo "   → Usuário: behringer@example.com"
    echo "   → Token gerado com sucesso"
else
    test_error "Falha no login"
    echo "   → Resposta: $login_response"
fi

echo ""
echo "3. VERIFICANDO FRONTEND (porta 5174)..."
echo "---------------------------------------"

# Testar se frontend está rodando
if curl -s http://localhost:5174 >/dev/null 2>&1; then
    test_ok "Frontend está respondendo na porta 5174"
else
    test_error "Frontend não está respondendo na porta 5174"
    exit 1
fi

echo ""
echo "4. VERIFICANDO CONFIGURAÇÃO DA API..."
echo "-------------------------------------"

# Verificar arquivo .env
if [ -f ".env" ]; then
    api_url=$(grep "VITE_API_URL" .env | cut -d'=' -f2)
    if [ "$api_url" = "http://localhost:5001/api" ]; then
        test_ok "Arquivo .env configurado corretamente"
        echo "   → VITE_API_URL: $api_url"
    else
        test_warning "Arquivo .env pode estar incorreto"
        echo "   → VITE_API_URL: $api_url"
        echo "   → Esperado: http://localhost:5001/api"
    fi
else
    test_warning "Arquivo .env não encontrado"
fi

# Verificar arquivo api.js
if [ -f "src/services/api.js" ]; then
    fallback_url=$(grep "localhost:" src/services/api.js | grep -o "http://localhost:[0-9]*/api")
    if [ "$fallback_url" = "http://localhost:5001/api" ]; then
        test_ok "Arquivo api.js configurado corretamente"
        echo "   → Fallback URL: $fallback_url"
    else
        test_warning "Arquivo api.js pode estar incorreto"
        echo "   → Fallback URL: $fallback_url"
        echo "   → Esperado: http://localhost:5001/api"
    fi
else
    test_error "Arquivo src/services/api.js não encontrado"
fi

echo ""
echo "5. VERIFICANDO PROCESSOS..."
echo "--------------------------"

# Verificar processos Node.js
backend_pid=$(lsof -ti:5001 2>/dev/null)
frontend_pid=$(lsof -ti:5174 2>/dev/null)

if [ ! -z "$backend_pid" ]; then
    test_ok "Backend rodando (PID: $backend_pid)"
else
    test_error "Backend não está rodando"
fi

if [ ! -z "$frontend_pid" ]; then
    test_ok "Frontend rodando (PID: $frontend_pid)"
else
    test_error "Frontend não está rodando"
fi

echo ""
echo "📊 RESUMO DO TESTE"
echo "=================="

if curl -s http://localhost:5001/api >/dev/null 2>&1 && curl -s http://localhost:5173 >/dev/null 2>&1; then
    test_ok "CONECTIVIDADE OK - Sistema pronto para uso!"
    echo ""
    echo "🚀 PRÓXIMOS PASSOS:"
    echo "1. Abra: http://localhost:5173"
    echo "2. Faça login com: behringer@example.com / 123456"
    echo "3. Teste as funcionalidades do sistema"
    echo ""
    echo "🔧 Se ainda houver problemas:"
    echo "- Limpe o cache do navegador (Ctrl+Shift+R)"
    echo "- Verifique o console do navegador (F12)"
    echo "- Execute: ./monitor-system.sh"
else
    test_error "PROBLEMAS DE CONECTIVIDADE DETECTADOS"
    echo ""
    echo "🔧 SOLUÇÕES:"
    echo "1. Reinicie os serviços:"
    echo "   ./start-backend.sh"
    echo "   ./start-frontend.sh"
    echo "2. Verifique os logs nos terminais"
    echo "3. Execute: ./fix-critical-issues.sh"
fi

echo ""
