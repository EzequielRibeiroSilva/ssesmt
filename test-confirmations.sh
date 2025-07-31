#!/bin/bash

echo "🔍 AUDITORIA DE CONFIRMAÇÕES DIGITAIS"
echo "===================================="
echo ""

BASE_URL="http://localhost:5002"
USER_EMAIL="apple@gmail.com"
USER_PASSWORD="123456"

# Login
echo "📡 Fazendo login..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"$USER_EMAIL\", \"password\": \"$USER_PASSWORD\"}")

TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
  echo "❌ Erro no login"
  exit 1
fi

echo "✅ Login realizado com sucesso"
echo ""

# Verificar colaboradores
echo "👥 Verificando colaboradores..."
EMPLOYEES_RESPONSE=$(curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/employees")
echo "📊 Resposta dos colaboradores:"
echo "$EMPLOYEES_RESPONSE" | jq '.' 2>/dev/null || echo "$EMPLOYEES_RESPONSE"
echo ""

# Verificar confirmações existentes
echo "📋 Verificando confirmações existentes..."
CONFIRMATIONS_RESPONSE=$(curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/confirmations")
echo "📊 Resposta das confirmações:"
echo "$CONFIRMATIONS_RESPONSE" | jq '.' 2>/dev/null || echo "$CONFIRMATIONS_RESPONSE"
echo ""

# Verificar estatísticas
echo "📈 Verificando estatísticas..."
STATS_RESPONSE=$(curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/confirmations/stats")
echo "📊 Resposta das estatísticas:"
echo "$STATS_RESPONSE" | jq '.' 2>/dev/null || echo "$STATS_RESPONSE"
echo ""

# Obter primeiro colaborador para criar confirmação de teste
FIRST_EMPLOYEE_ID=$(echo $EMPLOYEES_RESPONSE | jq -r '.data[0].id' 2>/dev/null)

if [ "$FIRST_EMPLOYEE_ID" != "null" ] && [ -n "$FIRST_EMPLOYEE_ID" ]; then
    echo "🧪 Criando confirmação de teste para colaborador: $FIRST_EMPLOYEE_ID"
    
    # Criar confirmação de ficha
    FICHA_DATA="{\"employeeId\": \"$FIRST_EMPLOYEE_ID\", \"email\": \"teste@example.com\"}"
    FICHA_RESPONSE=$(curl -s -X POST "$BASE_URL/api/confirmations/ficha" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "$FICHA_DATA")
    
    echo "📋 Resposta da criação de confirmação de ficha:"
    echo "$FICHA_RESPONSE" | jq '.' 2>/dev/null || echo "$FICHA_RESPONSE"
    echo ""
    
    # Verificar confirmações novamente
    echo "🔄 Verificando confirmações após criação..."
    CONFIRMATIONS_RESPONSE_2=$(curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/confirmations")
    echo "📊 Resposta das confirmações (após criação):"
    echo "$CONFIRMATIONS_RESPONSE_2" | jq '.' 2>/dev/null || echo "$CONFIRMATIONS_RESPONSE_2"
    echo ""
else
    echo "⚠️  Nenhum colaborador encontrado para criar confirmação de teste"
fi

echo "✅ Auditoria concluída!"
