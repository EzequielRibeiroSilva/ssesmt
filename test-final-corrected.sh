#!/bin/bash

echo "🎯 TESTE FINAL CORRIGIDO - Payload Evolution API Corrigido"
echo "=========================================================="
echo ""

BASE_URL="http://localhost:5002"
USER_EMAIL="apple@gmail.com"
USER_PASSWORD="123456"

# Dados únicos do colaborador
TIMESTAMP=$(date +%s)
EMPLOYEE_NAME="Ana Luiza Lima Corrigida $TIMESTAMP"
EMPLOYEE_MATRICULA="CORR$TIMESTAMP"
EMPLOYEE_CPF="564.313.320-24"
EMPLOYEE_SETOR="Setor A"
EMPLOYEE_FUNCAO="Função A"
EMPLOYEE_ADMISSAO="2025-07-21"
EMPLOYEE_STATUS="ativo"
EMPLOYEE_WHATSAPP="85991913656"

echo "📋 Dados do colaborador (únicos):"
echo "   Nome: $EMPLOYEE_NAME"
echo "   Matrícula: $EMPLOYEE_MATRICULA"
echo "   WhatsApp: $EMPLOYEE_WHATSAPP"
echo ""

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

echo "✅ Login realizado"
echo ""

# Obter unidade
UNITS_RESPONSE=$(curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/units")
UNIT_ID=$(echo $UNITS_RESPONSE | jq -r '.data[0].id' 2>/dev/null)
UNIT_NAME=$(echo $UNITS_RESPONSE | jq -r '.data[0].name' 2>/dev/null)

echo "✅ Unidade: $UNIT_NAME"
echo ""

# Criar colaborador
echo "👤 Criando colaborador com payload corrigido..."
EMPLOYEE_DATA="{
    \"name\": \"$EMPLOYEE_NAME\",
    \"matricula\": \"$EMPLOYEE_MATRICULA\",
    \"cpf\": \"$EMPLOYEE_CPF\",
    \"setor\": \"$EMPLOYEE_SETOR\",
    \"funcao\": \"$EMPLOYEE_FUNCAO\",
    \"admissao\": \"$EMPLOYEE_ADMISSAO\",
    \"status\": \"$EMPLOYEE_STATUS\",
    \"phone\": \"$EMPLOYEE_WHATSAPP\",
    \"unitId\": \"$UNIT_ID\",
    \"isPcd\": false
}"

EMPLOYEE_RESPONSE=$(curl -s -X POST "$BASE_URL/api/employees" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "$EMPLOYEE_DATA")

echo ""
echo "📋 RESPOSTA COMPLETA:"
echo "===================="
echo "$EMPLOYEE_RESPONSE" | jq '.' 2>/dev/null || echo "$EMPLOYEE_RESPONSE"
echo ""

# Análise detalhada
SUCCESS=$(echo $EMPLOYEE_RESPONSE | jq -r '.success' 2>/dev/null)
echo "🎯 RESULTADO FINAL:"
echo "=================="

if [ "$SUCCESS" = "true" ]; then
    echo "✅ COLABORADOR CRIADO COM SUCESSO!"
    
    EMPLOYEE_ID=$(echo $EMPLOYEE_RESPONSE | jq -r '.data.id' 2>/dev/null)
    echo "👤 ID: $EMPLOYEE_ID"
    
    # Análise do WhatsApp
    WHATSAPP_SENT=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.sent' 2>/dev/null)
    
    if [ "$WHATSAPP_SENT" = "true" ]; then
        echo ""
        echo "🎉 SUCESSO TOTAL! WHATSAPP ENVIADO!"
        echo "📱 Mensagem enviada para: $EMPLOYEE_WHATSAPP"
        
        CONFIRMATION_TOKEN=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.token' 2>/dev/null)
        CONFIRMATION_URL=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.confirmationUrl' 2>/dev/null)
        
        echo "🔗 Token: $CONFIRMATION_TOKEN"
        echo "🌐 URL: $CONFIRMATION_URL"
        
        echo ""
        echo "📲 DETALHES DA MENSAGEM:"
        echo "======================="
        MESSAGE_SENT=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.message' 2>/dev/null)
        echo "$MESSAGE_SENT"
        
    else
        echo ""
        echo "❌ WHATSAPP NÃO FOI ENVIADO"
        WHATSAPP_ERROR=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.error' 2>/dev/null)
        echo "🔍 Erro: $WHATSAPP_ERROR"
        
        echo ""
        echo "📊 DETALHES DO ERRO:"
        echo "==================="
        echo "$EMPLOYEE_RESPONSE" | jq '.whatsappConfirmation' 2>/dev/null
    fi
    
else
    echo "❌ ERRO AO CRIAR COLABORADOR"
    ERRORS=$(echo $EMPLOYEE_RESPONSE | jq '.errors' 2>/dev/null)
    echo "🔍 Erros: $ERRORS"
fi

echo ""
echo "🏁 TESTE FINALIZADO!"
echo ""
echo "📊 RESUMO:"
echo "========="
echo "   🔧 Correção aplicada: Payload Evolution API (text ao invés de textMessage)"
echo "   👥 Colaborador: $([ "$SUCCESS" = "true" ] && echo "✅ Criado" || echo "❌ Erro")"
echo "   📲 WhatsApp: $([ "$WHATSAPP_SENT" = "true" ] && echo "✅ Enviado" || echo "❌ Não enviado")"
echo ""

if [ "$WHATSAPP_SENT" = "true" ]; then
    echo "🎯 MISSÃO CUMPRIDA!"
    echo "   A correção do payload resolveu o problema!"
    echo "   O sistema está funcionando perfeitamente!"
else
    echo "⚠️  PRÓXIMOS PASSOS:"
    echo "   Verificar logs do backend para mais detalhes"
    echo "   Confirmar se a Evolution API está respondendo"
fi
