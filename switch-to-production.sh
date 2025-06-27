#!/bin/bash

# Script para alternar para ambiente de produção
echo "🔄 Alternando para ambiente de produção..."

# Parar containers se estiverem rodando
echo "⏹️  Parando containers..."
docker-compose down

# Copiar arquivo .env.production para .env
echo "📋 Copiando configurações de produção..."
cp .env.production .env

# Definir NODE_ENV como production
export NODE_ENV=production

# Limpar cache do Docker
echo "🧹 Limpando cache do Docker..."
docker system prune -f

# Remover node_modules do frontend para garantir instalação limpa
echo "🗑️  Removendo node_modules do frontend..."
rm -rf frontend/node_modules
rm -f frontend/package-lock.json

# Reconstruir containers
echo "🔨 Reconstruindo containers..."
docker-compose build --no-cache

# Iniciar containers em modo produção
echo "🚀 Iniciando containers em modo produção..."
NODE_ENV=production docker-compose up -d

# Aguardar alguns segundos para os containers iniciarem
echo "⏳ Aguardando containers iniciarem..."
sleep 10

# Verificar status dos containers
echo "📊 Status dos containers:"
docker-compose ps

# Verificar logs do frontend
echo "📋 Últimos logs do frontend:"
docker-compose logs --tail=20 frontend

echo "✅ Ambiente de produção configurado!"
echo "🌐 Frontend disponível em: http://143.198.231.202:5173"
echo "🔗 Backend disponível em: http://143.198.231.202:5002"
echo ""
echo "Para verificar logs em tempo real:"
echo "docker-compose logs -f frontend"
