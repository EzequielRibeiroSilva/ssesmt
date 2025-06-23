#!/bin/bash

echo "🚀 INICIANDO APLICAÇÃO SSESMT COMPLETA"
echo "======================================"

# Verificar se estamos no diretório correto
if [ ! -f "frontend/package.json" ] || [ ! -d "backend" ]; then
    echo "❌ Erro: Estrutura do projeto não encontrada"
    echo "📂 Certifique-se de estar no diretório raiz do projeto SSESMT"
    exit 1
fi

# Função para verificar se uma porta está em uso
check_port() {
    local port=$1
    if lsof -i :$port > /dev/null 2>&1; then
        return 0  # Porta em uso
    else
        return 1  # Porta livre
    fi
}

# Limpar processos anteriores
echo "🧹 Limpando processos anteriores..."
lsof -ti :5001 | xargs kill -9 2>/dev/null || true
lsof -ti :5173 | xargs kill -9 2>/dev/null || true
sleep 2

# Verificar dependências do backend
echo "📦 Verificando dependências do backend..."
if [ ! -d "backend/node_modules" ]; then
    echo "📦 Instalando dependências do backend..."
    cd backend && npm install && cd ..
fi

# Verificar dependências do frontend
echo "📦 Verificando dependências do frontend..."
if [ ! -d "frontend/node_modules" ]; then
    echo "📦 Instalando dependências do frontend..."
    cd frontend && npm install && cd ..
fi

# Limpar cache
echo "🧹 Limpando cache..."
rm -rf frontend/.vite
rm -rf frontend/dist
rm -rf frontend/node_modules/.vite

echo ""
echo "🚀 INICIANDO SERVIÇOS..."
echo "======================="

# Iniciar backend em background
echo "🔧 Iniciando backend na porta 5001..."
cd backend
npm run dev > ../backend.log 2>&1 &
BACKEND_PID=$!
cd ..

# Aguardar backend inicializar
echo "⏳ Aguardando backend inicializar..."
for i in {1..30}; do
    if curl -s http://localhost:5001/api > /dev/null 2>&1; then
        echo "✅ Backend iniciado com sucesso!"
        break
    fi
    if [ $i -eq 30 ]; then
        echo "❌ Timeout: Backend não iniciou em 30 segundos"
        echo "📋 Verificar logs: tail -f backend.log"
        kill $BACKEND_PID 2>/dev/null
        exit 1
    fi
    sleep 1
done

# Iniciar frontend em background
echo "🌐 Iniciando frontend na porta 5173..."
cd frontend
npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..

# Aguardar frontend inicializar
echo "⏳ Aguardando frontend inicializar..."
for i in {1..30}; do
    if curl -s http://localhost:5173 > /dev/null 2>&1; then
        echo "✅ Frontend iniciado com sucesso!"
        break
    fi
    if [ $i -eq 30 ]; then
        echo "❌ Timeout: Frontend não iniciou em 30 segundos"
        echo "📋 Verificar logs: tail -f frontend.log"
        kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
        exit 1
    fi
    sleep 1
done

echo ""
echo "🎉 APLICAÇÃO INICIADA COM SUCESSO!"
echo "================================="
echo "🌐 Frontend: http://localhost:5173"
echo "📡 Backend:  http://localhost:5001/api"
echo ""
echo "📋 Logs disponíveis:"
echo "   Backend:  tail -f backend.log"
echo "   Frontend: tail -f frontend.log"
echo ""
echo "🛑 Para parar todos os serviços:"
echo "   kill $BACKEND_PID $FRONTEND_PID"
echo ""
echo "✅ Abra seu navegador em: http://localhost:5173"

# Manter o script rodando
wait
