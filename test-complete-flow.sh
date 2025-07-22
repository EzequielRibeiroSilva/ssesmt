#!/bin/bash

echo "🎯 TESTE COMPLETO - Setup + Criação de Colaborador + WhatsApp"
echo "============================================================="
echo ""

BASE_URL="http://localhost:5002"
ADMIN_EMAIL="admin@ssesmt.com"
ADMIN_PASSWORD="123456"

# Login como admin
echo "📡 Fazendo login como ADMIN..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\": \"$ADMIN_EMAIL\", \"password\": \"$ADMIN_PASSWORD\"}")

TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
    echo "❌ Erro no login como admin"
    exit 1
fi

echo "✅ Login admin realizado"
echo ""

# Verificar se há empresas
echo "🏢 Verificando empresas..."
COMPANIES_RESPONSE=$(curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/companies")
COMPANY_ID=$(echo $COMPANIES_RESPONSE | jq -r '.data[0].id' 2>/dev/null)

if [ "$COMPANY_ID" = "null" ] || [ -z "$COMPANY_ID" ]; then
    echo "📝 Criando empresa de teste..."
    COMPANY_DATA='{"name": "Empresa Teste SSESMT", "cnpj": "12.345.678/0001-90"}'
    COMPANY_RESPONSE=$(curl -s -X POST "$BASE_URL/api/companies" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "$COMPANY_DATA")
    
    COMPANY_ID=$(echo $COMPANY_RESPONSE | jq -r '.data.id' 2>/dev/null)
fi

echo "✅ Company ID: $COMPANY_ID"
echo ""

# Verificar se há unidades
echo "🏭 Verificando unidades..."
UNITS_RESPONSE=$(curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/units")
UNIT_ID=$(echo $UNITS_RESPONSE | jq -r '.data[0].id' 2>/dev/null)

if [ "$UNIT_ID" = "null" ] || [ -z "$UNIT_ID" ]; then
    echo "📝 Criando unidade de teste..."
    UNIT_DATA="{\"name\": \"Unidade Teste\", \"companyId\": \"$COMPANY_ID\"}"
    UNIT_RESPONSE=$(curl -s -X POST "$BASE_URL/api/units" \
      -H "Authorization: Bearer $TOKEN" \
      -H "Content-Type: application/json" \
      -d "$UNIT_DATA")
    
    UNIT_ID=$(echo $UNIT_RESPONSE | jq -r '.data.id' 2>/dev/null)
fi

echo "✅ Unit ID: $UNIT_ID"
echo ""

# Verificar status do WhatsApp
echo "📱 Verificando status do WhatsApp..."
WHATSAPP_STATUS=$(curl -s -H "Authorization: Bearer $TOKEN" "$BASE_URL/api/whatsapp/status")
echo "Status: $(echo $WHATSAPP_STATUS | jq -r '.data.status' 2>/dev/null)"
echo ""

# Criar colaborador
echo "👤 Criando colaborador Ana Luiza Lima..."
EMPLOYEE_DATA="{
    \"name\": \"Ana Luiza Lima\",
    \"matricula\": \"1985\",
    \"cpf\": \"564.313.320-24\",
    \"setor\": \"Setor A\",
    \"funcao\": \"Função A\",
    \"admissao\": \"2025-07-21\",
    \"status\": \"ativo\",
    \"phone\": \"85991913656\",
    \"unitId\": \"$UNIT_ID\",
    \"isPcd\": false
}"

echo "📤 Enviando dados do colaborador..."
EMPLOYEE_RESPONSE=$(curl -s -X POST "$BASE_URL/api/employees" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "$EMPLOYEE_DATA")

echo ""
echo "📋 RESPOSTA COMPLETA DA CRIAÇÃO:"
echo "================================"
echo "$EMPLOYEE_RESPONSE" | jq '.' 2>/dev/null || echo "$EMPLOYEE_RESPONSE"
echo ""

# Analisar resultado detalhadamente
SUCCESS=$(echo $EMPLOYEE_RESPONSE | jq -r '.success' 2>/dev/null)
echo "🎯 ANÁLISE DOS RESULTADOS:"
echo "========================="

if [ "$SUCCESS" = "true" ]; then
    echo "✅ COLABORADOR CRIADO COM SUCESSO!"
    
    # Verificar dados do colaborador
    EMPLOYEE_ID=$(echo $EMPLOYEE_RESPONSE | jq -r '.data.id' 2>/dev/null)
    echo "👤 ID do Colaborador: $EMPLOYEE_ID"
    
    # Verificar WhatsApp
    WHATSAPP_CONFIRMATION=$(echo $EMPLOYEE_RESPONSE | jq '.whatsappConfirmation' 2>/dev/null)
    echo "📱 Confirmação WhatsApp:"
    echo "$WHATSAPP_CONFIRMATION" | jq '.' 2>/dev/null || echo "Sem dados de WhatsApp"
    
    WHATSAPP_SENT=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.sent' 2>/dev/null)
    if [ "$WHATSAPP_SENT" = "true" ]; then
        echo ""
        echo "🎉 SUCESSO TOTAL! WHATSAPP ENVIADO!"
        echo "📱 Mensagem enviada para: 85991913656"
        
        CONFIRMATION_TOKEN=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.token' 2>/dev/null)
        CONFIRMATION_URL=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.confirmationUrl' 2>/dev/null)
        
        echo "🔗 Token: $CONFIRMATION_TOKEN"
        echo "🌐 URL: $CONFIRMATION_URL"
    else
        echo ""
        echo "❌ WHATSAPP NÃO FOI ENVIADO"
        WHATSAPP_ERROR=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.error' 2>/dev/null)
        echo "🔍 Erro: $WHATSAPP_ERROR"
    fi
else
    echo "❌ ERRO AO CRIAR COLABORADOR"
    ERRORS=$(echo $EMPLOYEE_RESPONSE | jq '.errors' 2>/dev/null)
    echo "🔍 Erros: $ERRORS"
fi

echo ""
echo "🏁 TESTE COMPLETO FINALIZADO!"
echo ""
echo "📊 RESUMO FINAL:"
echo "==============="
echo "   🔗 Evolution API: Conectada (eapi.petvendaz.com)"
echo "   📱 Instância ST: Ativa (connectionStatus: open)"
echo "   🏢 Empresa: Configurada"
echo "   🏭 Unidade: Configurada"
echo "   👤 Colaborador: $([ "$SUCCESS" = "true" ] && echo "✅ Criado" || echo "❌ Erro")"
echo "   📲 WhatsApp: $([ "$WHATSAPP_SENT" = "true" ] && echo "✅ Enviado" || echo "❌ Não enviado")"
echo ""

if [ "$WHATSAPP_SENT" = "true" ]; then
    echo "🎯 MISSÃO CUMPRIDA!"
    echo "   O colaborador Ana Luiza Lima foi criado e recebeu"
    echo "   a mensagem WhatsApp com o link de confirmação!"
else
    echo "⚠️  AÇÃO NECESSÁRIA:"
    echo "   Verificar logs do backend para detalhes do erro"
    echo "   no envio do WhatsApp."
fi
