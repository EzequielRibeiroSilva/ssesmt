#!/bin/bash

echo "🚀 INICIANDO BACKEND SSESMT OTIMIZADO"
echo "===================================="

# Verificar se estamos no diretório correto
if [ ! -f "backend/package.json" ]; then
    echo "❌ Erro: Não foi possível encontrar package.json do backend"
    echo "📂 Certifique-se de estar no diretório raiz do projeto SSESMT"
    exit 1
fi

# Limpar processos anteriores na porta 5001
echo "🧹 Limpando processos na porta 5001..."
lsof -ti :5001 | xargs kill -9 2>/dev/null || true
sleep 2

# Verificar se o PostgreSQL está rodando
echo "🔍 Verificando PostgreSQL..."
if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    echo "❌ PostgreSQL não está rodando na porta 5432"
    echo "🔧 Inicie o PostgreSQL antes de continuar"
    exit 1
fi

echo "✅ PostgreSQL está rodando"

# Verificar se as dependências estão instaladas
if [ ! -d "backend/node_modules" ]; then
    echo "📦 Instalando dependências do backend..."
    cd backend && npm install && cd ..
fi

# Verificar arquivo .env
if [ ! -f "backend/.env" ]; then
    echo "❌ Arquivo .env não encontrado no backend"
    echo "🔧 Copie o arquivo .env.example e configure as variáveis"
    exit 1
fi

echo "✅ Configurações verificadas"

# Navegar para o diretório do backend
cd backend

echo "🚀 Iniciando servidor backend na porta 5001..."
echo "📡 API será acessível em: http://localhost:5001/api"
echo "🔗 Frontend deve apontar para: http://localhost:5001/api"
echo ""
echo "✅ Para parar o servidor, pressione Ctrl+C"
echo ""

# Iniciar o backend com node diretamente (sem nodemon para evitar reinicializações)
if [ "$1" = "--dev" ]; then
    echo "🔧 Modo desenvolvimento (com nodemon)"
    npm run dev
else
    echo "🚀 Modo produção (node direto)"
    npm start
fi
