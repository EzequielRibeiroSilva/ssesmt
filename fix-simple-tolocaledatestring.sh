#!/bin/bash

# Script simples para substituir TODAS as ocorrências de toLocaleDateString

echo "🔧 Iniciando correção simples de toLocaleDateString..."

# Função de formatação correta
CORRECT_FORMAT='if(!date)return"-";if(typeof date==="string"&&/^\\d{4}-\\d{2}-\\d{2}$/.test(date)){const[y,m,d]=date.split("-");return`${d}/${m}/${y}`}if(typeof date==="string"&&/^\\d{4}-\\d{2}-\\d{2}T/.test(date)){const[dp]=date.split("T");const[y,m,d]=dp.split("-");return`${d}/${m}/${y}`}const dt=new Date(date);if(isNaN(dt.getTime()))return"-";const y=dt.getUTCFullYear();const m=String(dt.getUTCMonth()+1).padStart(2,"0");const d=String(dt.getUTCDate()).padStart(2,"0");return`${d}/${m}/${y}`'

# Buscar todos os arquivos que contêm toLocaleDateString
FILES=$(find /var/www/ssesmt/frontend/src -name '*.js' -o -name '*.jsx' -o -name '*.ts' -o -name '*.tsx' | xargs grep -l 'toLocaleDateString' 2>/dev/null)

# Corrigir cada arquivo
for file in $FILES; do
    if [ -f "$file" ]; then
        echo "📝 Corrigindo arquivo: $file"
        
        # Backup do arquivo original
        cp "$file" "$file.backup.$(date +%Y%m%d_%H%M%S)"
        
        # Substituir TODAS as variações de toLocaleDateString
        sed -i.tmp \
            -e "s/new Date([^)]*)\\.toLocaleDateString('pt-BR')/(function(date){$CORRECT_FORMAT})(\\1)/g" \
            -e "s/new Date([^)]*)\\.toLocaleDateString(\"pt-BR\")/(function(date){$CORRECT_FORMAT})(\\1)/g" \
            "$file"
        
        # Remover arquivo temporário
        rm -f "$file.tmp"
        
        echo "✅ Arquivo corrigido: $file"
    fi
done

echo "🎉 Correção concluída! Fazendo rebuild do frontend..."

# Rebuild do frontend
cd /var/www/ssesmt/frontend
rm -rf dist
npm run build

echo "✅ Build concluído!"
