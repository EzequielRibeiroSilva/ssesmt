#!/bin/bash

# Script final para corrigir TODAS as ocorrências de toLocaleDateString

echo "🔧 Iniciando correção FINAL de toLocaleDateString..."

# Buscar todos os arquivos que contêm toLocaleDateString
FILES=$(find /var/www/ssesmt/frontend/src -name '*.js' -o -name '*.jsx' -o -name '*.ts' -o -name '*.tsx' | xargs grep -l 'toLocaleDateString' 2>/dev/null)

# Corrigir cada arquivo
for file in $FILES; do
    if [ -f "$file" ]; then
        echo "📝 Corrigindo arquivo: $file"
        
        # Backup do arquivo original
        cp "$file" "$file.backup.final.$(date +%Y%m%d_%H%M%S)"
        
        # Substituir usando perl (mais robusto que sed)
        perl -i -pe 's/new Date\([^)]*\)\.toLocaleDateString\(['"'"'"]pt-BR['"'"'"]\)/formatDateFixed($1)/g' "$file"
        
        # Adicionar a função formatDateFixed no início do arquivo se não existir
        if ! grep -q "formatDateFixed" "$file"; then
            # Criar arquivo temporário com a função
            cat > /tmp/formatDateFixed.js << 'EOF'
// FUNÇÃO CORRIGIDA PARA FORMATAÇÃO DE DATAS
const formatDateFixed = (dateString) => {
  if (!dateString) return 'N/A';
  
  // CORREÇÃO CRÍTICA: Sempre priorizar formato ISO string para evitar problemas de timezone
  if (typeof dateString === 'string') {
    // Formato ISO (YYYY-MM-DD) - conversão direta sem timezone
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      const [year, month, day] = dateString.split('-');
      return `${day}/${month}/${year}`;
    }
    
    // Formato ISO com horário (YYYY-MM-DDTHH:mm:ss) - extrair apenas a data
    if (/^\d{4}-\d{2}-\d{2}T/.test(dateString)) {
      const [datePart] = dateString.split('T');
      const [year, month, day] = datePart.split('-');
      return `${day}/${month}/${year}`;
    }
  }

  // Fallback para Date objects (usar com cuidado devido a timezone)
  const dateObj = new Date(dateString);
  if (isNaN(dateObj.getTime())) return 'N/A';

  // CORREÇÃO: Usar UTC para evitar conversões de timezone
  const year = dateObj.getUTCFullYear();
  const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getUTCDate()).padStart(2, '0');
  
  return `${day}/${month}/${year}`;
};

EOF
            
            # Inserir a função no início do arquivo
            cat /tmp/formatDateFixed.js "$file" > /tmp/temp_file && mv /tmp/temp_file "$file"
            rm -f /tmp/formatDateFixed.js
        fi
        
        echo "✅ Arquivo corrigido: $file"
    fi
done

echo "🎉 Correção concluída! Fazendo rebuild do frontend..."

# Rebuild do frontend
cd /var/www/ssesmt/frontend
rm -rf dist
npm run build

echo "✅ Build concluído!"
