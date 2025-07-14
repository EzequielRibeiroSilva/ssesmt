#!/bin/bash

# Teste simples de upload para debug
echo "🧪 TESTE SIMPLES - Upload Debug"
echo "==============================="

BASE_URL="http://localhost:5002"
EMAIL="apple@gmail.com"
PASSWORD="123456"

# Login
echo "📡 Fazendo login..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"$EMAIL\", \"password\": \"$PASSWORD\"}")

TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
UNIT_ID="62d78ed4-6f1f-4ee4-92f5-fa6905cae317"

if [ -z "$TOKEN" ]; then
  echo "❌ Erro no login"
  exit 1
fi

echo "✅ Login OK, Token: ${TOKEN:0:20}..."

# Teste com template XLSX
echo ""
echo "📊 Testando upload do template XLSX..."
if [ -f "templates/template_importacao_colaboradores.xlsx" ]; then
  echo "📁 Arquivo encontrado, tamanho: $(stat -f%z templates/template_importacao_colaboradores.xlsx) bytes"
  
  RESPONSE=$(curl -s -X POST \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@templates/template_importacao_colaboradores.xlsx" \
    -F "unitId=$UNIT_ID" \
    "$BASE_URL/api/employees/bulk-import/upload")
  
  echo "📋 Resposta:"
  echo "$RESPONSE"
else
  echo "❌ Template não encontrado"
fi

echo ""
echo "✅ Teste concluído - Verifique os logs do backend"
