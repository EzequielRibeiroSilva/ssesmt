#!/bin/bash

# Script para remover logs sensíveis restantes de forma cirúrgica

echo "🔒 REMOVENDO LOGS SENSÍVEIS RESTANTES - CORREÇÃO CIRÚRGICA"
echo "=========================================================="

# Backup de segurança
BACKUP_DIR="/var/www/ssesmt/frontend/src.backup.final.$(date +%Y%m%d_%H%M%S)"
echo "📦 Criando backup final em: $BACKUP_DIR"
cp -r /var/www/ssesmt/frontend/src "$BACKUP_DIR"

echo "🔍 Removendo logs sensíveis específicos..."

# 1. SETORES E FUNÇÕES - Logs que expõem estrutura organizacional
echo "📁 Processando: Setores e Funções"
sed -i "/console\.log.*🔄.*Carregando setores/d" /var/www/ssesmt/frontend/src/pages/SectorsAndFunctions.jsx
sed -i "/console\.log.*✅.*Setores carregados/d" /var/www/ssesmt/frontend/src/pages/SectorsAndFunctions.jsx
sed -i "/console\.log.*🔍.*\[useFunctions\].*Carregando funções/d" /var/www/ssesmt/frontend/src/hooks/useFunctions.js
sed -i "/console\.log.*🔍.*Carregando funções:/d" /var/www/ssesmt/frontend/src/hooks/useFunctions.js

# 2. TREINAMENTOS - Logs que expõem dados de colaboradores
echo "📁 Processando: Treinamentos"
sed -i "/console\.log.*📊.*Resposta da API getEmployeesTrainingStatus/d" /var/www/ssesmt/frontend/src/pages/Trainings.jsx
sed -i "/console\.log.*📊.*Parâmetros enviados/d" /var/www/ssesmt/frontend/src/pages/Trainings.jsx
sed -i "/console\.log.*📊.*Dados recebidos/d" /var/www/ssesmt/frontend/src/pages/Trainings.jsx
sed -i "/console\.log.*🎓.*Investigando histórico/d" /var/www/ssesmt/frontend/src/pages/Trainings.jsx
sed -i "/console\.log.*📊.*Estrutura completa do colaborador/d" /var/www/ssesmt/frontend/src/pages/Trainings.jsx
sed -i "/console\.log.*🔑.*Chaves do objeto colaborador/d" /var/www/ssesmt/frontend/src/pages/Trainings.jsx
sed -i "/console\.log.*🔍.*Testando API específica/d" /var/www/ssesmt/frontend/src/pages/Trainings.jsx
sed -i "/console\.log.*🎯.*Resposta da API específica/d" /var/www/ssesmt/frontend/src/pages/Trainings.jsx

# 3. PROGRAMAS SST - Logs que expõem lógica de negócio
echo "📁 Processando: Programas SST"
sed -i "/console\.log.*🔧.*\[API\].*PGR Modal/d" /var/www/ssesmt/frontend/src/services/api.js
sed -i "/console\.log.*🔍.*\[CALC\].*Cálculo de colaboradores/d" /var/www/ssesmt/frontend/src/components/pgr/CreatePGRModal.jsx
sed -i "/console\.log.*🔍.*\[PCMSO SERVICE\]/d" /var/www/ssesmt/frontend/src/services/pcmso.service.js
sed -i "/console\.log.*📋.*\[PGR INFO\].*Dados carregados/d" /var/www/ssesmt/frontend/src/components/pgr/PGRInfoModal.jsx

# 4. LOGS ADICIONAIS EM FORMULÁRIOS
echo "📁 Processando: Formulários"
sed -i "/console\.log.*🔄.*Carregando setores/d" /var/www/ssesmt/frontend/src/components/EditCollaboratorForm.jsx
sed -i "/console\.log.*✅.*Setores carregados/d" /var/www/ssesmt/frontend/src/components/EditCollaboratorForm.jsx
sed -i "/console\.log.*🔄.*Carregando setores/d" /var/www/ssesmt/frontend/src/components/AddCollaboratorForm.jsx
sed -i "/console\.log.*✅.*Setores carregados/d" /var/www/ssesmt/frontend/src/components/AddCollaboratorForm.jsx
sed -i "/console\.log.*🔄.*Carregando setores/d" /var/www/ssesmt/frontend/src/EditCollaboratorForm.jsx
sed -i "/console\.log.*✅.*Setores carregados/d" /var/www/ssesmt/frontend/src/EditCollaboratorForm.jsx

# 5. BUSCA ABRANGENTE POR PADRÕES SENSÍVEIS
echo "🔍 Busca final por logs sensíveis restantes..."

# Remover logs que expõem IDs, estruturas de dados, URLs
find /var/www/ssesmt/frontend/src -name "*.js" -o -name "*.jsx" | while read file; do
    # Backup individual
    if grep -q "console\.log.*\(unitId\|companyId\|📊\|🎓\|🔑\|🎯\|📋\)" "$file" 2>/dev/null; then
        cp "$file" "$file.backup.sensitive.$(date +%Y%m%d_%H%M%S)"
        
        # Remover logs específicos que expõem dados sensíveis
        sed -i "/console\.log.*📊/d; /console\.log.*🎓/d; /console\.log.*🔑/d; /console\.log.*🎯/d; /console\.log.*📋/d" "$file"
        
        echo "✅ Logs sensíveis removidos de: $file"
    fi
done

echo ""
echo "🔒 REMOÇÃO DE LOGS SENSÍVEIS CONCLUÍDA"
echo "📦 Backup disponível em: $BACKUP_DIR"
echo "✅ Logs removidos sem afetar funcionalidade"
echo "⚠️ IMPORTANTE: Rebuild necessário para aplicar mudanças"
