#!/bin/bash

# Script para corrigir importações de formatDateFixed

echo "🔧 Corrigindo importações de formatDateFixed..."

# Buscar todos os arquivos que contêm formatDateFixed
FILES=$(find /var/www/ssesmt/frontend/src -name '*.js' -o -name '*.jsx' -o -name '*.ts' -o -name '*.tsx' | xargs grep -l 'formatDateFixed' 2>/dev/null)

# Corrigir cada arquivo
for file in $FILES; do
    if [ -f "$file" ]; then
        echo "📝 Corrigindo arquivo: $file"
        
        # Backup do arquivo original
        cp "$file" "$file.backup.imports.$(date +%Y%m%d_%H%M%S)"
        
        # Verificar se já tem import de formatters
        if ! grep -q "from.*formatters" "$file"; then
            # Verificar se já tem outros imports
            if grep -q "^import" "$file"; then
                # Adicionar import após os outros imports
                sed -i '/^import.*$/a import { formatDateFixed } from "../utils/formatters";' "$file"
            else
                # Adicionar import no início do arquivo
                sed -i '1i import { formatDateFixed } from "../utils/formatters";' "$file"
            fi
        else
            # Se já tem import de formatters, adicionar formatDateFixed
            sed -i 's/from "\.\.\/utils\/formatters"/& \/\/ formatDateFixed added/' "$file"
            sed -i 's/import { \([^}]*\) } from "\.\.\/utils\/formatters"/import { \1, formatDateFixed } from "..\/utils\/formatters"/' "$file"
        fi
        
        # Remover definições locais de formatDateFixed se existirem
        sed -i '/\/\/ FUNÇÃO CORRIGIDA PARA FORMATAÇÃO DE DATAS/,/^};$/d' "$file"
        sed -i '/const formatDateFixed = /,/^};$/d' "$file"
        
        echo "✅ Arquivo corrigido: $file"
    fi
done

echo "🎉 Correção de importações concluída!"
