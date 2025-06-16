#!/bin/bash

echo "🚀 INICIANDO BACKEND SSESMT"
echo "=========================="

# Navegar para o diretório do backend
cd backend

# Verificar se estamos no diretório correto
if [ ! -f "package.json" ]; then
    echo "❌ Erro: Não foi possível encontrar package.json do backend"
    echo "📂 Certifique-se de estar no diretório raiz do projeto SSESMT"
    exit 1
fi

# Verificar se as dependências estão instaladas
if [ ! -d "node_modules" ]; then
    echo "📦 Instalando dependências do backend..."
    npm install
fi

# Limpar processos anteriores na porta 5001
echo "🧹 Limpando processos na porta 5001..."
lsof -ti :5001 | xargs kill -9 2>/dev/null || true

# Verificar se o banco de dados existe
if [ ! -f "database.sqlite" ]; then
    echo "⚠️  Banco de dados não encontrado. Será criado automaticamente."
fi

echo "🚀 Iniciando servidor backend na porta 5001..."
echo "📡 API será acessível em: http://localhost:5001/api"
echo "🔗 Frontend deve apontar para: http://localhost:5001/api"
echo ""
echo "✅ Para parar o servidor, pressione Ctrl+C"
echo ""

# Iniciar o backend
npm run dev
