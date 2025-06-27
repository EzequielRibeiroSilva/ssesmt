#!/bin/sh

# Script de inicialização que verifica NODE_ENV e executa o comando apropriado

echo "🚀 Iniciando SSESMT Backend..."
echo "NODE_ENV: $NODE_ENV"

if [ "$NODE_ENV" = "production" ]; then
    echo "🏭 Modo PRODUÇÃO - Iniciando com npm start"
    exec npm start
else
    echo "🔧 Modo DESENVOLVIMENTO - Iniciando com npm run dev"
    exec npm run dev
fi
