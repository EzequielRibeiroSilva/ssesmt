#!/bin/bash

echo "🧪 TESTE ENDPOINT SIMPLES"
echo "========================"

BASE_URL="http://localhost:5002"
EMAIL="apple@gmail.com"
PASSWORD="123456"

# Login
echo "📡 Fazendo login..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"$EMAIL\", \"password\": \"$PASSWORD\"}")

TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
  echo "❌ Erro no login"
  exit 1
fi

echo "✅ Login OK"

# Teste endpoint simples
echo ""
echo "🧪 Testando endpoint de teste..."
TEST_RESPONSE=$(curl -s -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  "$BASE_URL/api/employees/bulk-import/test")

echo "📋 Resposta do teste:"
echo "$TEST_RESPONSE"

# Teste status
echo ""
echo "🧪 Testando endpoint de status..."
STATUS_RESPONSE=$(curl -s -H "Authorization: Bearer $TOKEN" \
  "$BASE_URL/api/employees/bulk-import/status")

echo "📋 Resposta do status:"
echo "$STATUS_RESPONSE"

echo ""
echo "✅ Teste concluído"
