#!/bin/bash

# Script para remover importações duplicadas de formatDateFixed

echo "🔧 Removendo importações duplicadas de formatDateFixed..."

# Buscar todos os arquivos que contêm formatDateFixed
FILES=$(find /var/www/ssesmt/frontend/src -name '*.js' -o -name '*.jsx' -o -name '*.ts' -o -name '*.tsx' | xargs grep -l 'formatDateFixed' 2>/dev/null)

# Corrigir cada arquivo
for file in $FILES; do
    if [ -f "$file" ]; then
        echo "📝 Limpando arquivo: $file"
        
        # Backup do arquivo original
        cp "$file" "$file.backup.clean.$(date +%Y%m%d_%H%M%S)"
        
        # Remover todas as linhas de import de formatDateFixed
        sed -i '/import { formatDateFixed } from "\.\.\/utils\/formatters";/d' "$file"
        
        # Adicionar uma única importação correta no local apropriado
        if grep -q "^import" "$file"; then
            # Encontrar a primeira linha de import e adicionar após ela
            sed -i '0,/^import.*$/s//&\nimport { formatDateFixed } from "..\/utils\/formatters";/' "$file"
        else
            # Se não há imports, adicionar no início
            sed -i '1i import { formatDateFixed } from "../utils/formatters";' "$file"
        fi
        
        echo "✅ Arquivo limpo: $file"
    fi
done

echo "🎉 Limpeza de importações concluída!"
