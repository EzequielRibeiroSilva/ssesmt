#!/bin/bash

# Script para remover logs de debug restantes que expõem dados sensíveis

echo "🔒 REMOVENDO LOGS DE DEBUG RESTANTES - CORREÇÃO CRÍTICA DE SEGURANÇA"
echo "=" .repeat(70)

# Backup de segurança
BACKUP_DIR="/var/www/ssesmt/frontend/src.backup.security.final.$(date +%Y%m%d_%H%M%S)"
echo "📦 Criando backup final de segurança em: $BACKUP_DIR"
cp -r /var/www/ssesmt/frontend/src "$BACKUP_DIR"

# Arquivos específicos que contêm logs sensíveis restantes
SENSITIVE_FILES=(
    "/var/www/ssesmt/frontend/src/pages/SectorsAndFunctions.jsx"
    "/var/www/ssesmt/frontend/src/hooks/useFunctions.js"
    "/var/www/ssesmt/frontend/src/components/pgr/CreatePGRModal.jsx"
    "/var/www/ssesmt/frontend/src/services/pgr.service.js"
)

echo "🔍 Removendo logs sensíveis restantes..."

for file in "${SENSITIVE_FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "📝 Processando: $file"
        
        # Backup individual
        cp "$file" "$file.backup.security.final.$(date +%Y%m%d_%H%M%S)"
        
        # Remover logs específicos que expõem dados sensíveis
        
        # 1. Logs de setores e funções
        sed -i "/console\.log.*🔄.*Carregando setores/d" "$file"
        sed -i "/console\.log.*✅.*Setores carregados/d" "$file"
        sed -i "/console\.log.*🔍.*\[useFunctions\].*Carregando funções/d" "$file"
        sed -i "/console\.log.*🔍.*Carregando funções/d" "$file"
        
        # 2. Logs de cálculo de colaboradores (expõe lógica de negócio)
        sed -i "/console\.log.*🔍.*\[CALC\].*Cálculo de colaboradores/,/});/d" "$file"
        
        # 3. Logs de auditoria PGR (expõe IDs, URLs, estrutura)
        sed -i "/console\.log.*🔍.*\[AUDIT\].*PGRService/,/});/d" "$file"
        sed -i "/console\.log.*🔍.*\[AUDIT\].*Fazendo requisição GET/d" "$file"
        sed -i "/console\.log.*🔍.*\[AUDIT\].*Resposta recebida/,/});/d" "$file"
        sed -i "/console\.log.*🔍.*\[AUDIT\].*Erro:/,/});/d" "$file"
        
        # 4. Logs de API PGR Modal
        sed -i "/console\.log.*🔧.*\[API\].*PGR Modal/d" "$file"
        
        echo "✅ Arquivo processado: $file"
    else
        echo "⚠️ Arquivo não encontrado: $file"
    fi
done

# Buscar e remover outros logs sensíveis em todo o frontend
echo "🔍 Buscando outros logs sensíveis restantes..."

# Buscar por logs que podem expor dados sensíveis (padrões específicos)
find /var/www/ssesmt/frontend/src -name "*.js" -o -name "*.jsx" | while read file; do
    # Verificar se o arquivo contém logs potencialmente sensíveis
    if grep -q "console\.log.*\(unitId\|companyId\|🔍.*AUDIT\|🔍.*CALC\|🔄.*Carregando\|✅.*carregados\)" "$file" 2>/dev/null; then
        echo "🚨 ENCONTRADO LOG SENSÍVEL RESTANTE EM: $file"
        
        # Backup
        cp "$file" "$file.backup.security.final.$(date +%Y%m%d_%H%M%S)"
        
        # Remover logs que expõem dados sensíveis
        sed -i "/console\.log.*\(unitId\|companyId\|🔍.*AUDIT\|🔍.*CALC\|🔄.*Carregando\|✅.*carregados\)/d" "$file"
        
        echo "✅ Logs sensíveis removidos de: $file"
    fi
done

echo "🔒 REMOÇÃO FINAL DE LOGS SENSÍVEIS CONCLUÍDA"
echo "📦 Backup disponível em: $BACKUP_DIR"
echo "⚠️ IMPORTANTE: Rebuild do frontend necessário para aplicar mudanças"
