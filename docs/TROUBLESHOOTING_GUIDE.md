# 🚨 GUIA DE TROUBLESHOOTING - SISTEMA SSESMT

## 📋 ÍNDICE DE PROBLEMAS

1. [Problemas de Porta](#problemas-de-porta)
2. [Problemas de Processo](#problemas-de-processo)
3. [Problemas de Conectividade](#problemas-de-conectividade)
4. [Problemas de Performance](#problemas-de-performance)
5. [Problemas de Banco de Dados](#problemas-de-banco-de-dados)
6. [Problemas de Autenticação](#problemas-de-autenticação)
7. [Problemas de Deploy](#problemas-de-deploy)
8. [Comandos de Emergência](#comandos-de-emergência)

---

## 🔌 PROBLEMAS DE PORTA

### ❌ Erro: "EADDRINUSE: address already in use :::5001"

**Causa:** Processo anterior ainda está usando a porta 5001

**Solução Imediata:**
```bash
# Solução 1: Usar process manager (RECOMENDADO)
./scripts/process-manager.sh cleanup
./scripts/process-manager.sh start

# Solução 2: Manual
lsof -ti :5001 | xargs kill -9
./scripts/process-manager.sh start
```

**Prevenção:**
- Sempre usar `./scripts/process-manager.sh stop` antes de sair
- Nunca fechar terminal sem parar os processos

### ❌ Erro: "EADDRINUSE: address already in use :::5173"

**Causa:** Processo Vite anterior ainda está rodando

**Solução Imediata:**
```bash
# Solução 1: Process manager
./scripts/process-manager.sh cleanup

# Solução 2: Manual
lsof -ti :5173 | xargs kill -9
pkill -f "vite"
```

### ❌ Erro: "Cannot connect to backend"

**Causa:** Configuração de porta incorreta ou CORS

**Diagnóstico:**
```bash
# Verificar se backend está rodando
curl http://localhost:5001

# Verificar configuração CORS
grep -r "5174" . --exclude-dir=node_modules

# Verificar .env
cat backend/.env | grep CORS
```

**Solução:**
```bash
# Corrigir configurações
./scripts/process-manager.sh stop
# Verificar se backend/.env tem CORS_ORIGIN=http://localhost:5173
./scripts/process-manager.sh start
```

---

## ⚙️ PROBLEMAS DE PROCESSO

### ❌ Erro: "Process exited unexpectedly"

**Diagnóstico:**
```bash
# Verificar logs
tail -50 logs/backend.log
tail -50 logs/frontend.log

# Verificar status
./scripts/process-manager.sh status
```

**Soluções por Tipo de Erro:**

#### Erro de Dependência
```bash
# Reinstalar dependências
rm -rf node_modules package-lock.json
npm install

cd backend
rm -rf node_modules package-lock.json
npm install
cd ..

./scripts/process-manager.sh start
```

#### Erro de Memória
```bash
# Verificar uso de memória
ps aux | grep -E "node|vite" | awk '{print $2, $4, $11}'

# Reiniciar com limpeza
./scripts/process-manager.sh cleanup
./scripts/process-manager.sh start
```

#### Erro de Arquivo
```bash
# Verificar permissões
ls -la logs/
ls -la pids/

# Corrigir permissões
chmod 755 logs/ pids/
chmod 644 logs/*.log
```

### ❌ Erro: "Too many open files"

**Causa:** Limite de arquivos abertos atingido (comum com nodemon)

**Solução:**
```bash
# Verificar limite atual
ulimit -n

# Aumentar limite temporariamente
ulimit -n 4096

# Reiniciar com node direto (sem nodemon)
cd backend
node src/server.js &
```

**Solução Permanente:**
```bash
# Adicionar ao ~/.bashrc ou ~/.zshrc
echo "ulimit -n 4096" >> ~/.bashrc
source ~/.bashrc
```

---

## 🌐 PROBLEMAS DE CONECTIVIDADE

### ❌ Erro: "Network Error" no Frontend

**Diagnóstico Completo:**
```bash
# 1. Verificar se backend está respondendo
curl -v http://localhost:5001

# 2. Verificar CORS
curl -H "Origin: http://localhost:5173" -v http://localhost:5001/api/units

# 3. Verificar configurações
cat .env | grep VITE_
cat backend/.env | grep CORS

# 4. Verificar processo
./scripts/process-manager.sh status
```

**Soluções por Código de Erro:**

#### HTTP 0 (Sem resposta)
```bash
# Backend não está rodando
./scripts/process-manager.sh start
```

#### HTTP 404 (Not Found)
```bash
# Rota incorreta - verificar URLs
grep -r "api/" src/ --include="*.js"
```

#### HTTP 500 (Server Error)
```bash
# Erro no backend - verificar logs
tail -50 logs/backend.log
```

#### CORS Error
```bash
# Verificar configuração CORS
grep CORS_ORIGIN backend/.env
# Deve ser: CORS_ORIGIN=http://localhost:5173

# Se incorreto, corrigir e reiniciar
./scripts/process-manager.sh restart
```

### ❌ Erro: "Request timeout"

**Causa:** Backend lento ou travado

**Solução:**
```bash
# Verificar CPU/memória do backend
ps aux | grep "node.*server.js"

# Se alto uso, reiniciar
./scripts/process-manager.sh restart

# Verificar logs para erros
tail -100 logs/backend.log | grep -i error
```

---

## 🚀 PROBLEMAS DE PERFORMANCE

### ❌ Sistema Lento

**Diagnóstico:**
```bash
# Verificar recursos do sistema
top -p $(pgrep -f "node|vite")

# Verificar métricas
./scripts/health-monitor.sh check

# Verificar logs de performance
grep -i "slow\|timeout\|memory" logs/*.log
```

**Soluções:**

#### Alto Uso de CPU
```bash
# Identificar processo problemático
ps aux --sort=-%cpu | head -10

# Reiniciar processo específico
./scripts/process-manager.sh restart
```

#### Alto Uso de Memória
```bash
# Verificar vazamentos de memória
ps aux --sort=-%mem | head -10

# Limpar cache e reiniciar
npm cache clean --force
./scripts/process-manager.sh cleanup
./scripts/process-manager.sh start
```

#### Disco Cheio
```bash
# Verificar espaço
df -h

# Limpar logs antigos
find logs/ -name "*.log" -mtime +7 -delete

# Limpar node_modules se necessário
rm -rf node_modules backend/node_modules
npm install && cd backend && npm install
```

---

## 🗄️ PROBLEMAS DE BANCO DE DADOS

### ❌ Erro: "Connection refused" (PostgreSQL)

**Diagnóstico:**
```bash
# Verificar se PostgreSQL está rodando
pg_isready -h localhost -p 5432

# Verificar configuração
cat backend/.env | grep DB_
```

**Soluções:**

#### PostgreSQL não está rodando
```bash
# macOS
brew services start postgresql

# Linux
sudo systemctl start postgresql

# Verificar
pg_isready
```

#### Configuração incorreta
```bash
# Verificar variáveis de ambiente
echo $DB_HOST $DB_PORT $DB_NAME $DB_USER

# Testar conexão manual
psql -h localhost -p 5432 -U postgres -d ssesmt
```

### ❌ Erro: "Authentication failed"

**Solução:**
```bash
# Verificar senha no .env
cat backend/.env | grep DB_PASSWORD

# Resetar senha do PostgreSQL se necessário
sudo -u postgres psql
ALTER USER postgres PASSWORD 'nova_senha';
```

---

## 🔐 PROBLEMAS DE AUTENTICAÇÃO

### ❌ Erro: "JWT token invalid"

**Diagnóstico:**
```bash
# Verificar configuração JWT
cat backend/.env | grep JWT_SECRET

# Verificar logs de autenticação
grep -i "jwt\|auth\|token" logs/backend.log
```

**Soluções:**

#### JWT_SECRET não configurado
```bash
# Gerar novo secret
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Adicionar ao backend/.env
echo "JWT_SECRET=seu_secret_aqui" >> backend/.env

# Reiniciar backend
./scripts/process-manager.sh restart
```

#### Token expirado
```bash
# Limpar localStorage no browser
# Ou fazer logout/login novamente
```

---

## 🚀 PROBLEMAS DE DEPLOY

### ❌ Deploy Falha em Produção

**Diagnóstico:**
```bash
# Verificar logs de deploy
tail -50 /var/log/ssesmt/application.log

# Verificar status dos serviços
./scripts/production-manager.sh status

# Verificar saúde do sistema
./scripts/production-manager.sh health
```

**Soluções:**

#### Build falha
```bash
# Verificar dependências
npm ci
npm run build

# Se falhar, verificar logs
npm run build 2>&1 | tee build.log
```

#### Rollback automático
```bash
# Executar rollback
sudo ./scripts/production-manager.sh rollback

# Verificar se rollback foi bem-sucedido
./scripts/production-manager.sh health
```

---

## 🆘 COMANDOS DE EMERGÊNCIA

### 🚨 PARADA DE EMERGÊNCIA
```bash
# Parar TUDO imediatamente
./scripts/process-manager.sh stop
pkill -f "node"
pkill -f "vite"

# Verificar se tudo parou
ps aux | grep -E "node|vite"
```

### 🧹 LIMPEZA COMPLETA DE EMERGÊNCIA
```bash
# Matar todos os processos relacionados
sudo pkill -f "node.*server.js"
sudo pkill -f "nodemon"
sudo pkill -f "vite"

# Liberar portas forçadamente
sudo lsof -ti :5001 :5173 | xargs sudo kill -9

# Limpar arquivos temporários
rm -rf logs/*.log pids/*.pid

# Reiniciar do zero
./scripts/process-manager.sh start
```

### 🔄 RESET COMPLETO DO SISTEMA
```bash
# 1. Parar tudo
./scripts/process-manager.sh stop

# 2. Limpeza completa
./scripts/process-manager.sh cleanup

# 3. Limpar dependências
rm -rf node_modules backend/node_modules
rm -f package-lock.json backend/package-lock.json

# 4. Reinstalar tudo
npm install
cd backend && npm install && cd ..

# 5. Iniciar limpo
./scripts/process-manager.sh start
```

### 📊 DIAGNÓSTICO COMPLETO
```bash
# Script de diagnóstico completo
echo "=== DIAGNÓSTICO SSESMT ==="
echo "Data: $(date)"
echo
echo "=== PROCESSOS ==="
ps aux | grep -E "node|vite|postgres"
echo
echo "=== PORTAS ==="
lsof -i :5001 :5173 :5432
echo
echo "=== RECURSOS ==="
free -h
df -h
echo
echo "=== LOGS RECENTES ==="
tail -10 logs/backend.log 2>/dev/null || echo "Sem logs do backend"
tail -10 logs/frontend.log 2>/dev/null || echo "Sem logs do frontend"
echo
echo "=== CONFIGURAÇÕES ==="
cat .env 2>/dev/null | grep -v PASSWORD || echo "Sem .env"
cat backend/.env 2>/dev/null | grep -v PASSWORD || echo "Sem backend/.env"
```

---

## 📞 QUANDO PEDIR AJUDA

### 🔴 Situações Críticas (Contatar Imediatamente)
- Sistema não inicia após múltiplas tentativas
- Perda de dados ou corrupção de banco
- Falha de segurança ou acesso não autorizado
- Deploy de produção falhou e rollback não funciona

### 🟡 Situações Não-Críticas (Documentar e Reportar)
- Performance degradada mas sistema funcional
- Logs com warnings mas sem erros críticos
- Funcionalidades específicas com problemas

### 📋 Informações para Incluir no Reporte
1. **Comando executado** que causou o problema
2. **Mensagem de erro completa**
3. **Logs relevantes** (últimas 50 linhas)
4. **Output do diagnóstico completo** (script acima)
5. **Passos para reproduzir** o problema
6. **Ambiente** (desenvolvimento/produção)

---

## ✅ CHECKLIST DE RESOLUÇÃO

Antes de reportar um problema, verificar:

- [ ] Executei `./scripts/process-manager.sh cleanup`?
- [ ] Executei `./scripts/process-manager.sh start`?
- [ ] Verifiquei os logs em `logs/`?
- [ ] Verifiquei se as portas estão livres?
- [ ] Verifiquei as configurações `.env`?
- [ ] Tentei reiniciar o sistema?
- [ ] Executei o diagnóstico completo?
- [ ] Documentei o erro e os passos?

**Se todos os itens foram verificados e o problema persiste, então é hora de pedir ajuda! 🆘**
