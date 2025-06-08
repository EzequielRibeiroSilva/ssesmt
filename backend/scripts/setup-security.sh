#!/bin/bash

echo "🔒 Configurando segurança do SSESMT..."

# Verificar se o arquivo .env já existe
if [ -f ".env" ]; then
    echo "⚠️  Arquivo .env já existe. Fazendo backup..."
    cp .env .env.backup.$(date +%Y%m%d_%H%M%S)
fi

# Gerar chaves seguras
echo "🔑 Gerando chaves de segurança..."
JWT_SECRET=$(openssl rand -base64 64)
DB_PASSWORD=$(openssl rand -base64 16 | tr -d "=+/" | cut -c1-16)

# Criar arquivo .env com configurações seguras
cat > .env << EOF
# Server Configuration
PORT=5001
NODE_ENV=development

# CORS Configuration (para produção, especificar domínios permitidos)
CORS_ORIGIN=

# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ssesmt
DB_USER=postgres
DB_PASSWORD=$DB_PASSWORD

# JWT Configuration - CHAVE GERADA AUTOMATICAMENTE
JWT_SECRET=$JWT_SECRET
JWT_EXPIRES_IN=1h
JWT_REFRESH_EXPIRES_IN=7d

# Geocoding Configuration
NOMINATIM_BASE_URL=https://nominatim.openstreetmap.org
NOMINATIM_USER_AGENT=SSESMT/1.0 (Sistema de Segurança e Saúde no Trabalho)
GEOCODING_TIMEOUT=10000
GEOCODING_RATE_LIMIT=1000
EOF

echo "✅ Arquivo .env criado com configurações seguras!"
echo ""
echo "🔑 IMPORTANTE - Chaves geradas:"
echo "   JWT_SECRET: [GERADO AUTOMATICAMENTE - 64 bytes]"
echo "   DB_PASSWORD: $DB_PASSWORD"
echo ""
echo "⚠️  ATENÇÃO:"
echo "   1. Mantenha essas chaves seguras e não as compartilhe"
echo "   2. Para produção, configure CORS_ORIGIN com seu domínio"
echo "   3. Altere DB_PASSWORD no PostgreSQL para a senha gerada"
echo "   4. Nunca commite o arquivo .env no Git"
echo ""
echo "🚀 Configuração de segurança concluída!"
