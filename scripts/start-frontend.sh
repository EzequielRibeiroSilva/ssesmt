#!/bin/bash

echo "🚀 INICIANDO FRONTEND SSESMT"
echo "============================"

# Navegar para o diretório do frontend
cd frontend

# Verificar se estamos no diretório correto
if [ ! -f "package.json" ]; then
    echo "❌ Erro: Não foi possível encontrar package.json do frontend"
    echo "📂 Certifique-se de estar no diretório raiz do projeto SSESMT"
    exit 1
fi

# Verificar se as dependências estão instaladas
if [ ! -d "node_modules" ]; then
    echo "📦 Instalando dependências do frontend..."
    npm install
fi

# Limpar processos anteriores na porta 5173
echo "🧹 Limpando processos na porta 5173..."
lsof -ti :5173 | xargs kill -9 2>/dev/null || true

# Limpar cache do Vite
echo "🧹 Limpando cache do Vite..."
rm -rf .vite
rm -rf dist
rm -rf node_modules/.vite

# Verificar se o backend está rodando
echo "🔍 Verificando se o backend está rodando..."
if curl -s http://localhost:5001/api > /dev/null 2>&1; then
    echo "✅ Backend detectado na porta 5001"
else
    echo "⚠️  Backend não detectado na porta 5001"
    echo "🔧 Certifique-se de iniciar o backend primeiro com: ./start-backend.sh"
    echo ""
    echo "❓ Deseja continuar mesmo assim? (y/n)"
    read -r response
    if [[ ! "$response" =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

echo "🚀 Iniciando servidor frontend na porta 5173..."
echo "🌐 Aplicação será acessível em: http://localhost:5173"
echo "🔗 API configurada para: http://localhost:5001/api"
echo ""
echo "✅ Para parar o servidor, pressione Ctrl+C"
echo "🌐 Após iniciar, abra manualmente: http://localhost:5173"
echo ""

# Iniciar o frontend
npm run dev
