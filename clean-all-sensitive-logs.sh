#!/bin/bash

# Script para limpeza COMPLETA de logs sensíveis - Recuperação do trabalho perdido

echo "🧹 LIMPEZA COMPLETA DE LOGS SENSÍVEIS - RECUPERAÇÃO"
echo "=================================================="

# Backup de segurança
BACKUP_DIR="/var/www/ssesmt/frontend/src.backup.recovery.$(date +%Y%m%d_%H%M%S)"
echo "📦 Criando backup de recuperação em: $BACKUP_DIR"
cp -r /var/www/ssesmt/frontend/src "$BACKUP_DIR"

echo ""
echo "🎯 REMOVENDO LOGS SENSÍVEIS POR CATEGORIA..."

# 1. LOGS DE USUÁRIO (CRÍTICOS)
echo "🔒 Categoria 1: Logs de usuário (userId, userEmail, userType)"
find /var/www/ssesmt/frontend/src -name "*.js" -o -name "*.jsx" | xargs sed -i '
/console\.log.*userId/d
/console\.log.*userEmail/d
/console\.log.*userType/d
/console\.log.*🔄.*Carregando unidades para usuário/d
/console\.log.*✅.*Unidades carregadas/d
/console\.log.*🎯.*Selecionando unidade padrão/d
'

# 2. LOGS DE REQUISIÇÕES HTTP (CRÍTICOS)
echo "🔒 Categoria 2: Logs de requisições HTTP (request IDs, URLs)"
find /var/www/ssesmt/frontend/src -name "*.js" -o -name "*.jsx" | xargs sed -i '
/console\.log.*➡️.*GET/d
/console\.log.*⬅️.*GET/d
/console\.log.*➡️.*POST/d
/console\.log.*⬅️.*POST/d
/console\.log.*➡️.*PUT/d
/console\.log.*⬅️.*PUT/d
/console\.log.*➡️.*DELETE/d
/console\.log.*⬅️.*DELETE/d
'

# 3. LOGS DE COLABORADORES (SENSÍVEIS)
echo "🔒 Categoria 3: Logs de colaboradores (dados pessoais)"
find /var/www/ssesmt/frontend/src -name "*.js" -o -name "*.jsx" | xargs sed -i '
/console\.log.*🔍.*Buscando colaboradores para unidade/d
/console\.log.*✅.*Colaboradores carregados/d
/console\.log.*📊.*Estrutura completa do colaborador/d
/console\.log.*🔑.*Chaves do objeto colaborador/d
/console\.log.*🔍.*DADOS COMPLETOS DO COLABORADOR/d
/console\.log.*🔍.*functionId:/d
/console\.log.*🔍.*function object:/d
/console\.log.*🔍.*sectorId:/d
/console\.log.*🔍.*sector object:/d
'

# 4. LOGS DE TREINAMENTOS (SENSÍVEIS)
echo "🔒 Categoria 4: Logs de treinamentos (dados de colaboradores)"
find /var/www/ssesmt/frontend/src -name "*.js" -o -name "*.jsx" | xargs sed -i '
/console\.log.*📊.*Resposta da API getEmployeesTrainingStatus/d
/console\.log.*📊.*Parâmetros enviados/d
/console\.log.*📊.*Dados recebidos.*colaboradores/d
/console\.log.*🎓.*Investigando histórico/d
/console\.log.*🔍.*Testando API específica para colaborador/d
/console\.log.*🎯.*Resposta da API específica/d
'

# 5. LOGS DE SETORES E FUNÇÕES
echo "🔒 Categoria 5: Logs de setores e funções"
find /var/www/ssesmt/frontend/src -name "*.js" -o -name "*.jsx" | xargs sed -i '
/console\.log.*🔄.*Carregando setores/d
/console\.log.*✅.*Setores carregados/d
/console\.log.*🔍.*\[useFunctions\].*Carregando funções/d
/console\.log.*🔍.*Carregando funções:/d
/console\.log.*🔍.*getDisplayValue:/d
/console\.log.*🔍.*functions disponíveis:/d
/console\.log.*🔍.*sectors disponíveis:/d
/console\.log.*🔍.*sectorId.*→/d
/console\.log.*🔍.*functionId.*→/d
'

# 6. LOGS DE SIDEBAR E ALERTAS
echo "🔒 Categoria 6: Logs de sidebar e alertas"
find /var/www/ssesmt/frontend/src -name "*.js" -o -name "*.jsx" | xargs sed -i '
/console\.log.*🔍.*\[SIDEBAR\].*Verificação de alertas/d
/console\.log.*🔍.*\[SIDEBAR PGR\].*Verificação de alertas de PGR/d
'

# 7. LOGS DE PGR E AUDITORIA
echo "🔒 Categoria 7: Logs de PGR e auditoria"
find /var/www/ssesmt/frontend/src -name "*.js" -o -name "*.jsx" | xargs sed -i '
/console\.log.*🔧.*\[API\].*PGR Modal/d
/console\.log.*🔍.*\[CALC\].*Cálculo de colaboradores/d
/console\.log.*🔍.*\[AUDIT\].*PGRService/d
/console\.log.*🔍.*\[AUDIT\].*Fazendo requisição/d
/console\.log.*🔍.*\[AUDIT\].*Resposta recebida/d
'

# 8. LOGS DIVERSOS COM EMOJIS
echo "🔒 Categoria 8: Logs diversos com emojis"
find /var/www/ssesmt/frontend/src -name "*.js" -o -name "*.jsx" | xargs sed -i '
/console\.log.*📊.*Resposta recebida:/d
/console\.log.*✅.*PDF.*gerado e baixado/d
'

echo ""
echo "🧹 LIMPEZA COMPLETA CONCLUÍDA"
echo "📦 Backup disponível em: $BACKUP_DIR"
echo "✅ Logs sensíveis removidos de todas as categorias"
echo "⚠️ IMPORTANTE: Rebuild necessário para aplicar mudanças"
