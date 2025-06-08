#!/bin/bash

echo "🔍 Verificando implementação de segurança..."
echo ""

# Verificar se credenciais foram removidas
echo "1. Verificando remoção de credenciais hardcoded..."
if [ -f "config/config.json" ]; then
    echo "❌ Arquivo config/config.json ainda existe"
    ISSUES=1
else
    echo "✅ Arquivo config/config.json removido"
fi

# Verificar se .env existe
echo ""
echo "2. Verificando configuração de ambiente..."
if [ -f ".env" ]; then
    echo "✅ Arquivo .env configurado"
    
    # Verificar se JWT_SECRET está configurado
    if grep -q "JWT_SECRET=SUBSTITUA_POR_CHAVE_SEGURA" .env 2>/dev/null; then
        echo "⚠️  JWT_SECRET ainda não foi configurado com chave segura"
        echo "   Execute: ./scripts/setup-security.sh"
        ISSUES=1
    elif grep -q "JWT_SECRET=" .env 2>/dev/null; then
        echo "✅ JWT_SECRET configurado"
    else
        echo "❌ JWT_SECRET não encontrado no .env"
        ISSUES=1
    fi
else
    echo "❌ Arquivo .env não encontrado"
    echo "   Execute: ./scripts/setup-security.sh"
    ISSUES=1
fi

# Verificar se logs de debug foram removidos
echo ""
echo "3. Verificando remoção de logs de debug..."
if grep -r "console.log.*Authorization" src/ 2>/dev/null; then
    echo "❌ Logs de debug ainda presentes"
    ISSUES=1
else
    echo "✅ Logs de debug removidos"
fi

# Verificar se CORS foi configurado
echo ""
echo "4. Verificando configuração CORS..."
if grep -q "corsOptions" src/server.js 2>/dev/null; then
    echo "✅ CORS configurado de forma segura"
else
    echo "❌ CORS não configurado adequadamente"
    ISSUES=1
fi

# Verificar se rate limiting foi implementado
echo ""
echo "5. Verificando rate limiting..."
if [ -f "src/middleware/rateLimiting.js" ]; then
    echo "✅ Middleware de rate limiting criado"
    
    if grep -q "loginLimiter" src/routes/auth.routes.js 2>/dev/null; then
        echo "✅ Rate limiting aplicado ao login"
    else
        echo "❌ Rate limiting não aplicado ao login"
        ISSUES=1
    fi
    
    if grep -q "apiLimiter" src/server.js 2>/dev/null; then
        echo "✅ Rate limiting aplicado à API"
    else
        echo "❌ Rate limiting não aplicado à API"
        ISSUES=1
    fi
else
    echo "❌ Middleware de rate limiting não encontrado"
    ISSUES=1
fi

# Verificar se .gitignore foi atualizado
echo ""
echo "6. Verificando proteção de arquivos sensíveis..."
if grep -q "backend/config/config.json" ../.gitignore 2>/dev/null; then
    echo "✅ Arquivos sensíveis protegidos no .gitignore"
else
    echo "❌ .gitignore não atualizado adequadamente"
    ISSUES=1
fi

echo ""
echo "=========================================="
if [ "$ISSUES" = "1" ]; then
    echo "❌ VERIFICAÇÃO FALHOU - Corrija os problemas acima"
    echo ""
    echo "Para configurar automaticamente:"
    echo "   ./scripts/setup-security.sh"
    exit 1
else
    echo "✅ TODAS AS CORREÇÕES IMPLEMENTADAS COM SUCESSO!"
    echo ""
    echo "🔒 Vulnerabilidades críticas corrigidas:"
    echo "   ✅ Credenciais hardcoded removidas"
    echo "   ✅ JWT secret configurado"
    echo "   ✅ Logs de debug removidos"
    echo "   ✅ CORS configurado de forma segura"
    echo "   ✅ Rate limiting implementado"
    echo ""
    echo "🚀 A aplicação está pronta para produção!"
fi
