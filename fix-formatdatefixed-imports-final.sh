#!/bin/bash

# Script para adicionar importação de formatDateFixed em todos os arquivos que usam a função

echo "🔧 ADICIONANDO IMPORTAÇÕES DE formatDateFixed - CORREÇÃO FINAL"
echo "================================================================"

# Encontrar todos os arquivos que usam formatDateFixed
FILES_WITH_FORMATDATEFIXED=$(find /var/www/ssesmt/frontend/src -name "*.js" -o -name "*.jsx" | xargs grep -l "formatDateFixed" 2>/dev/null)

echo "📁 Arquivos encontrados que usam formatDateFixed:"
echo "$FILES_WITH_FORMATDATEFIXED"
echo ""

for file in $FILES_WITH_FORMATDATEFIXED; do
    echo "🔍 Processando: $file"
    
    # Verificar se já tem a importação
    if grep -q "import.*formatDateFixed.*from.*formatters" "$file"; then
        echo "✅ Já tem importação: $file"
    else
        echo "➕ Adicionando importação: $file"
        
        # Backup
        cp "$file" "$file.backup.formatdatefixed.$(date +%Y%m%d_%H%M%S)"
        
        # Determinar o caminho relativo correto baseado na profundidade do diretório
        DEPTH=$(echo "$file" | sed 's|/var/www/ssesmt/frontend/src/||' | tr -cd '/' | wc -c)
        
        if [ $DEPTH -eq 0 ]; then
            # src/ - mesmo nível
            IMPORT_PATH="./utils/formatters"
        elif [ $DEPTH -eq 1 ]; then
            # src/pages/ ou src/components/ - um nível acima
            IMPORT_PATH="../utils/formatters"
        elif [ $DEPTH -eq 2 ]; then
            # src/components/subdir/ - dois níveis acima
            IMPORT_PATH="../../utils/formatters"
        elif [ $DEPTH -eq 3 ]; then
            # src/components/subdir/subdir/ - três níveis acima
            IMPORT_PATH="../../../utils/formatters"
        else
            # Fallback para casos mais profundos
            IMPORT_PATH="../utils/formatters"
        fi
        
        # Adicionar a importação após a última linha de import existente
        LAST_IMPORT_LINE=$(grep -n "^import" "$file" | tail -1 | cut -d: -f1)
        
        if [ -n "$LAST_IMPORT_LINE" ]; then
            # Adicionar após a última importação
            sed -i "${LAST_IMPORT_LINE}a import { formatDateFixed } from \"$IMPORT_PATH\";" "$file"
        else
            # Se não há imports, adicionar no início
            sed -i "1i import { formatDateFixed } from \"$IMPORT_PATH\";" "$file"
        fi
        
        echo "✅ Importação adicionada: $file (caminho: $IMPORT_PATH)"
    fi
    echo ""
done

echo "🎯 CORREÇÃO DE IMPORTAÇÕES CONCLUÍDA"
echo "📦 Backups criados com timestamp para segurança"
echo "⚠️ IMPORTANTE: Rebuild necessário para aplicar mudanças"
