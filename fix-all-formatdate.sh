#!/bin/bash

# Script para corrigir todas as funções formatDate que usam toLocaleDateString

echo "🔧 Iniciando correção de todas as funções formatDate..."

# Função para corrigir formatDate em um arquivo
fix_formatdate_in_file() {
    local file="$1"
    echo "📝 Corrigindo arquivo: $file"
    
    # Backup do arquivo original
    cp "$file" "$file.backup.$(date +%Y%m%d_%H%M%S)"
    
    # Substituir a função formatDate problemática
    sed -i.tmp 's/formatDate(t){return t?new Date(t)\.toLocaleDateString("pt-BR"):"-"}/formatDate(t){if(!t)return"-";if(typeof t==="string"&&\/^\\d{4}-\\d{2}-\\d{2}$\/.test(t)){const[y,m,d]=t.split("-");return`${d}\/${m}\/${y}`}if(typeof t==="string"&&\/^\\d{4}-\\d{2}-\\d{2}T\/.test(t)){const[dp]=t.split("T");const[y,m,d]=dp.split("-");return`${d}\/${m}\/${y}`}const dt=new Date(t);if(isNaN(dt.getTime()))return"-";const y=dt.getUTCFullYear();const m=String(dt.getUTCMonth()+1).padStart(2,"0");const d=String(dt.getUTCDate()).padStart(2,"0");return`${d}\/${m}\/${y}`}/g' "$file"
    
    # Remover arquivo temporário
    rm -f "$file.tmp"
    
    echo "✅ Arquivo corrigido: $file"
}

# Lista de arquivos para corrigir
FILES=(
    "/var/www/ssesmt/frontend/src/components/pcmso/ViewPCMSOModal.jsx"
    "/var/www/ssesmt/frontend/src/components/pcmso/PCMSOInfoModal.jsx"
    "/var/www/ssesmt/frontend/src/components/pcmso/CreatePCMSOModal.jsx"
    "/var/www/ssesmt/frontend/src/components/trainings/TrainingTimeline.jsx"
    "/var/www/ssesmt/frontend/src/components/trainings/IframePDFViewer.jsx"
)

# Corrigir cada arquivo
for file in "${FILES[@]}"; do
    if [ -f "$file" ]; then
        fix_formatdate_in_file "$file"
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
