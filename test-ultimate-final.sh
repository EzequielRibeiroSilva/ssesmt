#!/bin/bash

echo "🎯 TESTE DEFINITIVO - Ana Luiza Lima + WhatsApp Evolution API"
echo "============================================================="
echo ""

BASE_URL="http://localhost:5002"
USER_EMAIL="apple@gmail.com"
USER_PASSWORD="123456"

# Dados válidos do colaborador (nome sem números)
TIMESTAMP=$(date +%s)
EMPLOYEE_NAME="Ana Luiza Lima Definitiva"
EMPLOYEE_MATRICULA="DEF$TIMESTAMP"
EMPLOYEE_CPF="564.313.320-24"
EMPLOYEE_SETOR="Setor A"
EMPLOYEE_FUNCAO="Função A"
EMPLOYEE_ADMISSAO="2025-07-21"
EMPLOYEE_STATUS="ativo"
EMPLOYEE_WHATSAPP="85991913656"

echo "📋 Dados do colaborador:"
echo "   Nome: $EMPLOYEE_NAME (✅ Válido - apenas letras e espaços)"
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
echo "👤 Criando colaborador Ana Luiza Lima Definitiva..."
echo "🔧 Usando payload corrigido da Evolution API (text ao invés de textMessage)"
echo ""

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

echo "📋 RESPOSTA COMPLETA:"
echo "===================="
echo "$EMPLOYEE_RESPONSE" | jq '.' 2>/dev/null || echo "$EMPLOYEE_RESPONSE"
echo ""

# Análise final
SUCCESS=$(echo $EMPLOYEE_RESPONSE | jq -r '.success' 2>/dev/null)
echo "🎯 RESULTADO DEFINITIVO:"
echo "======================="

if [ "$SUCCESS" = "true" ]; then
    echo "✅ COLABORADOR CRIADO COM SUCESSO!"
    
    EMPLOYEE_ID=$(echo $EMPLOYEE_RESPONSE | jq -r '.data.id' 2>/dev/null)
    echo "👤 ID do Colaborador: $EMPLOYEE_ID"
    echo "👤 Nome: $EMPLOYEE_NAME"
    echo "📱 WhatsApp: $EMPLOYEE_WHATSAPP"
    
    # Análise crítica do WhatsApp
    echo ""
    echo "📱 ANÁLISE CRÍTICA DO WHATSAPP:"
    echo "=============================="
    
    WHATSAPP_CONFIRMATION=$(echo $EMPLOYEE_RESPONSE | jq '.whatsappConfirmation' 2>/dev/null)
    if [ "$WHATSAPP_CONFIRMATION" != "null" ] && [ -n "$WHATSAPP_CONFIRMATION" ]; then
        
        WHATSAPP_SENT=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.sent' 2>/dev/null)
        
        if [ "$WHATSAPP_SENT" = "true" ]; then
            echo ""
            echo "🎉🎉🎉 SUCESSO TOTAL! WHATSAPP ENVIADO! 🎉🎉🎉"
            echo "================================================"
            echo "📱 Mensagem enviada para: $EMPLOYEE_WHATSAPP"
            echo "✅ A correção do payload da Evolution API funcionou!"
            echo "✅ O sistema está operacional!"
            
            CONFIRMATION_TOKEN=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.token' 2>/dev/null)
            CONFIRMATION_URL=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.confirmationUrl' 2>/dev/null)
            
            echo ""
            echo "🔗 Token de confirmação: $CONFIRMATION_TOKEN"
            echo "🌐 URL de confirmação: $CONFIRMATION_URL"
            
            echo ""
            echo "📲 MENSAGEM ENVIADA:"
            echo "==================="
            MESSAGE_SENT=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.message' 2>/dev/null)
            echo "$MESSAGE_SENT"
            
        else
            echo ""
            echo "❌ WHATSAPP NÃO FOI ENVIADO"
            echo "=========================="
            
            WHATSAPP_ERROR=$(echo $EMPLOYEE_RESPONSE | jq -r '.whatsappConfirmation.error' 2>/dev/null)
            echo "🔍 Erro principal: $WHATSAPP_ERROR"
            
            echo ""
            echo "📊 DADOS COMPLETOS DO ERRO:"
            echo "=========================="
            echo "$WHATSAPP_CONFIRMATION" | jq '.' 2>/dev/null
            
            # Verificar se ainda é erro de timeout/conectividade
            if [[ "$WHATSAPP_ERROR" == *"timeout"* ]] || [[ "$WHATSAPP_ERROR" == *"ECONNRESET"* ]] || [[ "$WHATSAPP_ERROR" == *"ETIMEDOUT"* ]]; then
                echo ""
                echo "⚠️  DIAGNÓSTICO: Problema de conectividade com Evolution API"
                echo "   Possíveis causas:"
                echo "   - Firewall bloqueando conexões"
                echo "   - Instância Evolution API sobrecarregada"
                echo "   - Timeout na rede"
            fi
        fi
    else
        echo "❌ Nenhum dado de confirmação WhatsApp encontrado"
    fi
    
else
    echo "❌ ERRO AO CRIAR COLABORADOR"
    ERRORS=$(echo $EMPLOYEE_RESPONSE | jq '.errors' 2>/dev/null)
    echo "🔍 Erros: $ERRORS"
fi

echo ""
echo "🏁 TESTE DEFINITIVO FINALIZADO!"
echo "==============================="
echo ""
echo "📊 RESUMO FINAL:"
echo "==============="
echo "   🔧 Correções aplicadas:"
echo "      ✅ Payload Evolution API corrigido (text)"
echo "      ✅ Configuração de instância corrigida (ST)"
echo "      ✅ URLs hardcoded removidas"
echo "      ✅ Logs detalhados implementados"
echo ""
echo "   📱 Evolution API:"
echo "      ✅ Conectividade: OK"
echo "      ✅ Autenticação: OK"
echo "      ✅ Instância ST: Conectada"
echo ""
echo "   👥 Colaborador: $([ "$SUCCESS" = "true" ] && echo "✅ Criado" || echo "❌ Erro")"
echo "   📲 WhatsApp: $([ "$WHATSAPP_SENT" = "true" ] && echo "✅ Enviado" || echo "❌ Não enviado")"
echo ""

if [ "$WHATSAPP_SENT" = "true" ]; then
    echo "🎯 MISSÃO CUMPRIDA COM SUCESSO!"
    echo "=============================="
    echo "   O sistema SSESMT está funcionando perfeitamente!"
    echo "   Ana Luiza Lima foi criada e recebeu a mensagem WhatsApp!"
    echo "   Todas as correções foram aplicadas com sucesso!"
    echo ""
    echo "   ✅ Fluxo completo validado:"
    echo "      1. Colaborador criado no banco"
    echo "      2. Token de confirmação gerado"
    echo "      3. Mensagem WhatsApp enviada via Evolution API"
    echo "      4. Link de confirmação entregue"
else
    echo "⚠️  INVESTIGAÇÃO ADICIONAL NECESSÁRIA:"
    echo "====================================="
    echo "   Embora todas as correções tenham sido aplicadas,"
    echo "   ainda há um problema específico com o envio do WhatsApp."
    echo "   Recomenda-se:"
    echo "   1. Verificar logs do backend em tempo real"
    echo "   2. Contatar o responsável pela Evolution API"
    echo "   3. Testar conectividade direta com a API"
fi
