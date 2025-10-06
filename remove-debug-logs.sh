#!/bin/bash

# Script para remover logs de debug sensíveis do frontend em produção

echo "🔒 REMOVENDO LOGS DE DEBUG SENSÍVEIS - SEGURANÇA CRÍTICA"
echo "=" .repeat(60)

# Backup de segurança
BACKUP_DIR="/var/www/ssesmt/frontend/src.backup.security.$(date +%Y%m%d_%H%M%S)"
echo "📦 Criando backup de segurança em: $BACKUP_DIR"
cp -r /var/www/ssesmt/frontend/src "$BACKUP_DIR"

# Arquivos específicos que contêm logs sensíveis
SENSITIVE_FILES=(
    "/var/www/ssesmt/frontend/src/context/UnitContext.jsx"
    "/var/www/ssesmt/frontend/src/components/layout/Sidebar.jsx"
    "/var/www/ssesmt/frontend/src/services/api.js"
)

echo "🔍 Analisando arquivos sensíveis..."

for file in "${SENSITIVE_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "📝 Processando: $file"
        
        # Backup individual
        cp "$file" "$file.backup.security.$(date +%Y%m%d_%H%M%S)"
        
        # Remover logs específicos que expõem dados sensíveis
        
        # 1. Logs do UnitContext que expõem userId, userEmail, userType
        sed -i "/console\.log.*🔄.*Carregando unidades para usuário/,/});/d" "$file"
        sed -i "/console\.log.*✅.*Unidades carregadas/,/});/d" "$file"
        sed -i "/console\.log.*✅.*Unidade do localStorage ainda válida/d" "$file"
        sed -i "/console\.log.*🎯.*Selecionando unidade padrão/d" "$file"
        sed -i "/console\.log.*🎯.*Mantendo unidade selecionada/d" "$file"
        
        # 2. Logs do Sidebar que expõem estrutura de alertas
        sed -i "/console\.log.*🔍.*\[SIDEBAR\].*Verificação de alertas/,/});/d" "$file"
        sed -i "/console\.log.*🔍.*\[SIDEBAR PGR\].*Verificação de alertas de PGR/,/});/d" "$file"
        
        # 3. Logs da API que expõem requests/responses (manter apenas se DEBUG_SST=true)
        # Estes já estão condicionados, mas vamos garantir que não vazem em produção
        sed -i "s/import\.meta\.env\.VITE_DEBUG_SST === 'true'/false/g" "$file"
        
        # 4. Remover qualquer console.log que contenha dados de usuário
        sed -i "/console\.log.*userId.*userEmail.*userType/d" "$file"
        sed -i "/console\.log.*totalAlerts.*urgentAlerts/d" "$file"
        sed -i "/console\.log.*totalPGRAlerts.*urgentPGRAlerts/d" "$file"
        
        echo "✅ Arquivo processado: $file"
    else
        echo "⚠️ Arquivo não encontrado: $file"
    fi
done

# Buscar e remover outros logs sensíveis em todo o frontend
echo "🔍 Buscando outros logs sensíveis..."

# Buscar por logs que podem expor dados sensíveis
find /var/www/ssesmt/frontend/src -name "*.js" -o -name "*.jsx" | while read file; do
    # Verificar se o arquivo contém logs potencialmente sensíveis
    if grep -q "console\.log.*\(userId\|userEmail\|userType\|token\|password\|jwt\|api.*key\)" "$file" 2>/dev/null; then
        echo "🚨 ENCONTRADO LOG SENSÍVEL EM: $file"
        
        # Backup
        cp "$file" "$file.backup.security.$(date +%Y%m%d_%H%M%S)"
        
        # Remover logs que expõem dados sensíveis
        sed -i "/console\.log.*\(userId\|userEmail\|userType\|token\|password\|jwt\|api.*key\)/d" "$file"
        
        echo "✅ Logs sensíveis removidos de: $file"
    fi
done

echo "🔒 REMOÇÃO DE LOGS SENSÍVEIS CONCLUÍDA"
echo "📦 Backup disponível em: $BACKUP_DIR"
echo "⚠️ IMPORTANTE: Rebuild do frontend necessário para aplicar mudanças"
