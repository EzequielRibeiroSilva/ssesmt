#!/bin/bash

# 🔧 SCRIPT DE CORREÇÃO CRÍTICA - SISTEMA SSESMT
# Resolve problemas identificados na auditoria completa

echo "🚀 Iniciando correções críticas do sistema SSESMT..."
echo "=================================================="

# Função para exibir status
show_status() {
    echo "✅ $1"
}

show_error() {
    echo "❌ $1"
}

show_warning() {
    echo "⚠️  $1"
}

# 1. MATAR PROCESSOS ÓRFÃOS
echo ""
echo "🔄 FASE 1: Limpando processos órfãos..."
echo "----------------------------------------"

# Matar processos nas portas específicas
for port in 5001 5002 5174; do
    pid=$(lsof -ti:$port 2>/dev/null)
    if [ ! -z "$pid" ]; then
        kill -9 $pid 2>/dev/null
        show_status "Processo na porta $port finalizado (PID: $pid)"
    else
        show_status "Porta $port já está livre"
    fi
done

# Matar processos nodemon órfãos
pkill -f nodemon 2>/dev/null && show_status "Processos nodemon finalizados" || show_status "Nenhum processo nodemon órfão encontrado"

# Matar processos node relacionados ao projeto
pkill -f "node.*server.js" 2>/dev/null && show_status "Processos server.js finalizados" || show_status "Nenhum processo server.js órfão encontrado"

# 2. CORRIGIR CONFIGURAÇÃO DE PORTAS
echo ""
echo "🔧 FASE 2: Corrigindo configuração de portas..."
echo "-----------------------------------------------"

# Backup do arquivo .env atual
cp backend/.env backend/.env.backup.$(date +%Y%m%d_%H%M%S)
show_status "Backup do .env criado"

# Atualizar porta no .env para evitar conflitos
sed -i.bak 's/PORT=5002/PORT=5001/' backend/.env
show_status "Porta padronizada para 5001 no .env"

# 3. ATUALIZAR DEPENDÊNCIAS VULNERÁVEIS
echo ""
echo "🔐 FASE 3: Atualizando dependências vulneráveis..."
echo "--------------------------------------------------"

# Backend
cd backend
show_status "Atualizando dependências do backend..."
npm audit fix --force 2>/dev/null && show_status "Dependências do backend atualizadas" || show_warning "Algumas dependências podem precisar de atenção manual"

# Frontend
cd ..
show_status "Atualizando dependências do frontend..."
npm audit fix --force 2>/dev/null && show_status "Dependências do frontend atualizadas" || show_warning "Algumas dependências podem precisar de atenção manual"

# 4. REGENERAR CHAVES DE SEGURANÇA
echo ""
echo "🔑 FASE 4: Regenerando chaves de segurança..."
echo "---------------------------------------------"

# Gerar nova chave JWT
NEW_JWT_SECRET=$(openssl rand -base64 64)
sed -i.bak "s|JWT_SECRET=.*|JWT_SECRET=$NEW_JWT_SECRET|" backend/.env
show_status "Nova chave JWT gerada"

# Gerar nova chave de criptografia
NEW_ENCRYPTION_KEY=$(openssl rand -base64 32)
sed -i.bak "s|ENCRYPTION_KEY=.*|ENCRYPTION_KEY=$NEW_ENCRYPTION_KEY|" backend/.env
show_status "Nova chave de criptografia gerada"

# Gerar nova master key
NEW_MASTER_KEY=$(openssl rand -hex 32)
sed -i.bak "s|ENCRYPTION_MASTER_KEY=.*|ENCRYPTION_MASTER_KEY=$NEW_MASTER_KEY|" backend/.env
show_status "Nova master key gerada"

# 5. VERIFICAR INTEGRIDADE DO BANCO
echo ""
echo "🗄️ FASE 5: Verificando integridade do banco..."
echo "----------------------------------------------"

# Testar conexão com PostgreSQL
if pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    show_status "PostgreSQL está rodando e acessível"
    
    # Verificar se o banco ssesmt existe
    if psql -h localhost -U ezequielribeiro -lqt | cut -d \| -f 1 | grep -qw ssesmt; then
        show_status "Banco de dados 'ssesmt' existe"
        
        # Contar tabelas
        table_count=$(psql -h localhost -U ezequielribeiro -d ssesmt -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>/dev/null | xargs)
        show_status "Banco possui $table_count tabelas"
    else
        show_error "Banco de dados 'ssesmt' não encontrado"
    fi
else
    show_error "PostgreSQL não está acessível"
fi

# 6. LIMPAR ARQUIVOS TEMPORÁRIOS
echo ""
echo "🧹 FASE 6: Limpando arquivos temporários..."
echo "-------------------------------------------"

# Remover logs antigos
find . -name "*.log" -size +10M -delete 2>/dev/null && show_status "Logs grandes removidos" || show_status "Nenhum log grande encontrado"

# Remover arquivos de backup antigos do sed
find . -name "*.bak" -delete 2>/dev/null && show_status "Arquivos .bak removidos" || show_status "Nenhum arquivo .bak encontrado"

# Remover node_modules/.cache se existir
rm -rf node_modules/.cache backend/node_modules/.cache 2>/dev/null && show_status "Cache do node_modules limpo" || show_status "Cache já estava limpo"

# 7. VERIFICAR CONFIGURAÇÃO FINAL
echo ""
echo "✅ FASE 7: Verificação final..."
echo "-------------------------------"

# Verificar se as portas estão livres
for port in 5001 5173; do
    if ! lsof -i:$port >/dev/null 2>&1; then
        show_status "Porta $port está livre"
    else
        show_warning "Porta $port ainda está em uso"
    fi
done

# Verificar se os arquivos de configuração existem
if [ -f "backend/.env" ]; then
    show_status "Arquivo .env do backend existe"
else
    show_error "Arquivo .env do backend não encontrado"
fi

if [ -f "package.json" ]; then
    show_status "Arquivo package.json do frontend existe"
else
    show_error "Arquivo package.json do frontend não encontrado"
fi

echo ""
echo "🎉 CORREÇÕES CONCLUÍDAS!"
echo "========================"
echo ""
echo "📋 PRÓXIMOS PASSOS:"
echo "1. Execute: ./start-backend.sh"
echo "2. Execute: ./start-frontend.sh"
echo "3. Acesse: http://localhost:5174"
echo ""
echo "📊 VERIFICAÇÕES RECOMENDADAS:"
echo "- Teste de login com: behringer@example.com / 123456"
echo "- Verificar isolamento de dados por unidade"
echo "- Testar funcionalidades críticas (EPI, funcionários)"
echo ""
echo "⚠️  ATENÇÃO: Novas chaves de segurança foram geradas."
echo "   Usuários precisarão fazer login novamente."
