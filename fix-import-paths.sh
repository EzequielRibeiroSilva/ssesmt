#!/bin/bash

# Script para corrigir caminhos de importação de formatDateFixed

echo "🔧 Corrigindo caminhos de importação..."

# Função para calcular o caminho relativo correto
get_relative_path() {
    local file_path="$1"
    local depth=$(echo "$file_path" | grep -o "/" | wc -l)
    
    # Remover /var/www/ssesmt/frontend/src/ do início
    local relative_path=$(echo "$file_path" | sed 's|/var/www/ssesmt/frontend/src/||')
    
    # Contar níveis de profundidade
    local levels=$(echo "$relative_path" | grep -o "/" | wc -l)
    
    # Construir caminho relativo
    local dots=""
    for ((i=0; i<levels; i++)); do
        dots="../$dots"
    done
    
    echo "${dots}utils/formatters"
}

# Buscar todos os arquivos que contêm formatDateFixed
FILES=$(find /var/www/ssesmt/frontend/src -name '*.js' -o -name '*.jsx' -o -name '*.ts' -o -name '*.tsx' | xargs grep -l 'formatDateFixed' 2>/dev/null)

# Corrigir cada arquivo
for file in $FILES; do
    if [ -f "$file" ]; then
        echo "📝 Corrigindo caminhos em: $file"
        
        # Backup do arquivo original
        cp "$file" "$file.backup.paths.$(date +%Y%m%d_%H%M%S)"
        
        # Calcular caminho correto
        correct_path=$(get_relative_path "$file")
        
        # Corrigir importação
        sed -i "s|from \"[^\"]*formatters\"|from \"$correct_path\"|g" "$file"
        
        echo "✅ Caminhos corrigidos em: $file (usando $correct_path)"
    fi
done

echo "🎉 Correção de caminhos concluída!"
