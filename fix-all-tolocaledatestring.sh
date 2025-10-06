#!/bin/bash

# Script para corrigir TODAS as ocorrências de toLocaleDateString

echo "🔧 Iniciando correção de TODAS as funções toLocaleDateString..."

# Função para corrigir formatDate em um arquivo
fix_tolocaledatestring_in_file() {
    local file="$1"
    echo "📝 Corrigindo arquivo: $file"
    
    # Backup do arquivo original
    cp "$file" "$file.backup.$(date +%Y%m%d_%H%M%S)"
    
    # Substituir todas as variações de formatDate problemáticas
    sed -i.tmp \
        -e 's/formatDate(t){return t?new Date(t)\.toLocaleDateString("pt-BR"):"-"}/formatDate(t){if(!t)return"-";if(typeof t==="string"&&\/^\\d{4}-\\d{2}-\\d{2}$\/.test(t)){const[y,m,d]=t.split("-");return`${d}\/${m}\/${y}`}if(typeof t==="string"&&\/^\\d{4}-\\d{2}-\\d{2}T\/.test(t)){const[dp]=t.split("T");const[y,m,d]=dp.split("-");return`${d}\/${m}\/${y}`}const dt=new Date(t);if(isNaN(dt.getTime()))return"-";const y=dt.getUTCFullYear();const m=String(dt.getUTCMonth()+1).padStart(2,"0");const d=String(dt.getUTCDate()).padStart(2,"0");return`${d}\/${m}\/${y}`}/g' \
        -e 's/formatDate:\s*\([^)]*\)\s*=>\s*{\s*return\s*new\s*Date([^)]*)\s*\.\s*toLocaleDateString\s*(\s*"pt-BR"\s*)\s*;\s*}/formatDate:(date)=>{if(!date)return"-";if(typeof date==="string"&&\/^\\d{4}-\\d{2}-\\d{2}$\/.test(date)){const[y,m,d]=date.split("-");return`${d}\/${m}\/${y}`}if(typeof date==="string"&&\/^\\d{4}-\\d{2}-\\d{2}T\/.test(date)){const[dp]=date.split("T");const[y,m,d]=dp.split("-");return`${d}\/${m}\/${y}`}const dt=new Date(date);if(isNaN(dt.getTime()))return"-";const y=dt.getUTCFullYear();const m=String(dt.getUTCMonth()+1).padStart(2,"0");const d=String(dt.getUTCDate()).padStart(2,"0");return`${d}\/${m}\/${y}`}/g' \
        -e 's/formatDate:\s*([^)]*)\s*=>\s*new\s*Date([^)]*)\s*\.\s*toLocaleDateString\s*(\s*"pt-BR"\s*)/formatDate:(date)=>{if(!date)return"-";if(typeof date==="string"&&\/^\\d{4}-\\d{2}-\\d{2}$\/.test(date)){const[y,m,d]=date.split("-");return`${d}\/${m}\/${y}`}if(typeof date==="string"&&\/^\\d{4}-\\d{2}-\\d{2}T\/.test(date)){const[dp]=date.split("T");const[y,m,d]=dp.split("-");return`${d}\/${m}\/${y}`}const dt=new Date(date);if(isNaN(dt.getTime()))return"-";const y=dt.getUTCFullYear();const m=String(dt.getUTCMonth()+1).padStart(2,"0");const d=String(dt.getUTCDate()).padStart(2,"0");return`${d}\/${m}\/${y}`}/g' \
        -e 's/const\s*formatDate\s*=\s*([^)]*)\s*=>\s*{\s*return\s*new\s*Date([^)]*)\s*\.\s*toLocaleDateString\s*(\s*"pt-BR"\s*)\s*;\s*}/const formatDate=(date)=>{if(!date)return"-";if(typeof date==="string"&&\/^\\d{4}-\\d{2}-\\d{2}$\/.test(date)){const[y,m,d]=date.split("-");return`${d}\/${m}\/${y}`}if(typeof date==="string"&&\/^\\d{4}-\\d{2}-\\d{2}T\/.test(date)){const[dp]=date.split("T");const[y,m,d]=dp.split("-");return`${d}\/${m}\/${y}`}const dt=new Date(date);if(isNaN(dt.getTime()))return"-";const y=dt.getUTCFullYear();const m=String(dt.getUTCMonth()+1).padStart(2,"0");const d=String(dt.getUTCDate()).padStart(2,"0");return`${d}\/${m}\/${y}`}/g' \
        -e 's/const\s*formatDate\s*=\s*([^)]*)\s*=>\s*new\s*Date([^)]*)\s*\.\s*toLocaleDateString\s*(\s*"pt-BR"\s*)/const formatDate=(date)=>{if(!date)return"-";if(typeof date==="string"&&\/^\\d{4}-\\d{2}-\\d{2}$\/.test(date)){const[y,m,d]=date.split("-");return`${d}\/${m}\/${y}`}if(typeof date==="string"&&\/^\\d{4}-\\d{2}-\\d{2}T\/.test(date)){const[dp]=date.split("T");const[y,m,d]=dp.split("-");return`${d}\/{m}\/${y}`}const dt=new Date(date);if(isNaN(dt.getTime()))return"-";const y=dt.getUTCFullYear();const m=String(dt.getUTCMonth()+1).padStart(2,"0");const d=String(dt.getUTCDate()).padStart(2,"0");return`${d}\/${m}\/${y}`}/g' \
        "$file"
    
    # Remover arquivo temporário
    rm -f "$file.tmp"
    
    echo "✅ Arquivo corrigido: $file"
}

# Buscar todos os arquivos que contêm toLocaleDateString
FILES=$(find /var/www/ssesmt/frontend/src -name '*.js' -o -name '*.jsx' -o -name '*.ts' -o -name '*.tsx' | xargs grep -l 'toLocaleDateString' 2>/dev/null)

# Corrigir cada arquivo
for file in $FILES; do
    if [ -f "$file" ]; then
        fix_tolocaledatestring_in_file "$file"
    else
        echo "⚠️ Arquivo não encontrado: $file"
    fi
done

echo "🎉 Correção concluída! Fazendo rebuild do frontend..."

# Rebuild do frontend
cd /var/www/ssesmt/frontend
rm -rf dist
npm run build

echo "✅ Build concluído!"
