#!/bin/bash

# Script para alternar para ambiente de desenvolvimento
echo "🔄 Alternando para ambiente de desenvolvimento..."

# Parar containers se estiverem rodando
echo "⏹️  Parando containers..."
docker-compose down

# Copiar arquivo .env.example para .env (ou usar configurações de dev)
echo "📋 Copiando configurações de desenvolvimento..."
cp .env.example .env

# Definir NODE_ENV como development
export NODE_ENV=development

# Limpar cache do Docker
echo "🧹 Limpando cache do Docker..."
docker system prune -f

# Iniciar containers em modo desenvolvimento
echo "🚀 Iniciando containers em modo desenvolvimento..."
NODE_ENV=development docker-compose up -d

# Aguardar alguns segundos para os containers iniciarem
echo "⏳ Aguardando containers iniciarem..."
sleep 10

# Verificar status dos containers
echo "📊 Status dos containers:"
docker-compose ps

# Verificar logs do frontend
echo "📋 Últimos logs do frontend:"
docker-compose logs --tail=20 frontend

echo "✅ Ambiente de desenvolvimento configurado!"
echo "🌐 Frontend disponível em: http://localhost:5173"
echo "🔗 Backend disponível em: http://localhost:5002"
echo ""
echo "Para verificar logs em tempo real:"
echo "docker-compose logs -f frontend"
