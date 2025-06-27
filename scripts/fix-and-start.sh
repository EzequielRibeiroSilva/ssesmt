#!/bin/bash

echo "🔧 CORREÇÃO EMERGENCIAL DO FRONTEND SSESMT"
echo "=========================================="

# Navegar para o diretório correto
cd /Users/ezequielribeiro/Desktop/ssesmt

# Matar qualquer processo na porta 5173
echo "🔪 Matando processos na porta 5173..."
pkill -f "vite"
pkill -f "5173"
lsof -ti :5173 | xargs kill -9 2>/dev/null || true

# Matar qualquer processo Node.js travado
echo "🔪 Matando processos Node.js travados..."
pkill -f "node.*vite"
pkill -f "npm.*dev"

# Limpar cache agressivamente
echo "🧹 Limpeza agressiva de cache..."
rm -rf node_modules/.vite
rm -rf .vite
rm -rf dist
rm -rf node_modules/.cache

# Verificar se o Node.js está funcionando
echo "🔍 Testando Node.js..."
node -e "console.log('✅ Node.js funcionando')"

# Verificar se o npm está funcionando
echo "🔍 Testando npm..."
npm --version

# Reinstalar dependências críticas
echo "📦 Reinstalando dependências críticas..."
npm install vite @vitejs/plugin-react --force

# Tentar iniciar com diferentes métodos
echo "🚀 Tentativa 1: npm run dev"
timeout 10s npm run dev &
sleep 5

# Se não funcionou, tentar com npx
if ! curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo "🚀 Tentativa 2: npx vite"
    pkill -f "npm.*dev"
    timeout 10s npx vite --host 0.0.0.0 --port 5173 &
    sleep 5
fi

# Se ainda não funcionou, tentar com node direto
if ! curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo "🚀 Tentativa 3: node_modules/.bin/vite"
    pkill -f "vite"
    timeout 10s ./node_modules/.bin/vite --host 0.0.0.0 --port 5173 &
    sleep 5
fi

# Verificar se funcionou
if curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo "✅ FRONTEND INICIADO COM SUCESSO!"
    echo "🌐 Acesse: http://localhost:5173"
    echo "🔗 Backend: http://localhost:5002"
else
    echo "❌ FALHA AO INICIAR FRONTEND"
    echo "🔍 Verificando logs..."
    ps aux | grep vite
    netstat -an | grep 5173
fi
