#!/bin/bash

# Script para corrigir definitivamente as importações de formatDateFixed

echo "🔧 Correção final das importações de formatDateFixed..."

# Buscar todos os arquivos que contêm formatDateFixed
FILES=$(find /var/www/ssesmt/frontend/src -name '*.js' -o -name '*.jsx' -o -name '*.ts' -o -name '*.tsx' | xargs grep -l 'formatDateFixed' 2>/dev/null)

# Corrigir cada arquivo
for file in $FILES; do
    if [ -f "$file" ]; then
        echo "📝 Corrigindo definitivamente: $file"
        
        # Backup do arquivo original
        cp "$file" "$file.backup.final.$(date +%Y%m%d_%H%M%S)"
        
        # Remover TODAS as linhas que contêm import de formatDateFixed
        sed -i '/formatDateFixed.*from.*formatters/d' "$file"
        
        # Verificar se já existe algum import de formatters
        if grep -q 'from.*formatters' "$file"; then
            # Se já existe import de formatters, adicionar formatDateFixed a ele
            sed -i 's/import { \([^}]*\) } from "\([^"]*formatters[^"]*\)"/import { \1, formatDateFixed } from "\2"/' "$file"
        else
            # Se não existe, adicionar novo import após os outros imports
            if grep -q "^import" "$file"; then
                # Encontrar a última linha de import e adicionar após ela
                sed -i '/^import.*$/a import { formatDateFixed } from "../utils/formatters";' "$file" | head -1
            else
                # Se não há imports, adicionar no início
                sed -i '1i import { formatDateFixed } from "../utils/formatters";' "$file"
            fi
        fi
        
        echo "✅ Arquivo corrigido definitivamente: $file"
    fi
done

echo "🎉 Correção final concluída!"
