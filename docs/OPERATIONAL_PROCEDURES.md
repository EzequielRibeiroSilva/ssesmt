# 🛡️ PROCEDIMENTOS OPERACIONAIS - SISTEMA SSESMT

## 📋 ÍNDICE

1. [Visão Geral](#visão-geral)
2. [Scripts de Gerenciamento](#scripts-de-gerenciamento)
3. [Procedimentos de Desenvolvimento](#procedimentos-de-desenvolvimento)
4. [Procedimentos de Produção](#procedimentos-de-produção)
5. [Monitoramento e Alertas](#monitoramento-e-alertas)
6. [Troubleshooting](#troubleshooting)
7. [Backup e Recovery](#backup-e-recovery)
8. [Checklist de Operações](#checklist-de-operações)

---

## 🎯 VISÃO GERAL

Este documento define os procedimentos operacionais para garantir **ZERO CONFLITOS DE PORTA** e **ESTABILIDADE TOTAL** do sistema SSESMT em desenvolvimento e produção.

### 🔧 Arquitetura de Scripts

```
scripts/
├── process-manager.sh      # Gerenciamento robusto de processos
├── health-monitor.sh       # Monitoramento e recuperação automática
├── production-manager.sh   # Gestão de produção com zero downtime
└── utils/
    ├── port-checker.sh     # Verificação de portas
    └── system-cleaner.sh   # Limpeza de processos órfãos
```

---

## 🚀 SCRIPTS DE GERENCIAMENTO

### 1. Process Manager (`process-manager.sh`)

**Função:** Gerenciamento robusto de processos com verificações rigorosas

```bash
# Iniciar sistema completo (RECOMENDADO)
./scripts/process-manager.sh start

# Parar todos os processos
./scripts/process-manager.sh stop

# Reiniciar com limpeza completa
./scripts/process-manager.sh restart

# Verificar status detalhado
./scripts/process-manager.sh status

# Executar healthcheck
./scripts/process-manager.sh health

# Limpeza forçada de processos órfãos
./scripts/process-manager.sh cleanup
```

**Características:**
- ✅ Mata TODOS os processos órfãos
- ✅ Libera portas completamente antes de iniciar
- ✅ Verificações rigorosas de inicialização
- ✅ Timeout automático para evitar travamentos
- ✅ Logs estruturados para debugging

### 2. Health Monitor (`health-monitor.sh`)

**Função:** Monitoramento contínuo com recuperação automática

```bash
# Iniciar monitoramento em background
./scripts/health-monitor.sh start

# Parar monitoramento
./scripts/health-monitor.sh stop

# Status do monitor
./scripts/health-monitor.sh status

# Verificação única
./scripts/health-monitor.sh check

# Relatório de saúde
./scripts/health-monitor.sh report
```

**Características:**
- 🔍 Monitoramento de CPU, memória e tempo de resposta
- 🚨 Alertas automáticos por email/webhook
- 🔄 Recuperação automática de falhas
- 📊 Métricas detalhadas
- 🕵️ Detecção de processos órfãos

### 3. Production Manager (`production-manager.sh`)

**Função:** Gestão completa de produção

```bash
# Deploy com zero downtime
./scripts/production-manager.sh deploy

# Iniciar serviços de produção
./scripts/production-manager.sh start

# Restart sem downtime
./scripts/production-manager.sh restart

# Status de produção
./scripts/production-manager.sh status

# Backup completo
./scripts/production-manager.sh backup

# Rollback automático
./scripts/production-manager.sh rollback
```

---

## 💻 PROCEDIMENTOS DE DESENVOLVIMENTO

### ⚡ INÍCIO RÁPIDO (DESENVOLVIMENTO)

```bash
# 1. SEMPRE usar o process manager
./scripts/process-manager.sh start

# 2. Verificar se tudo está funcionando
./scripts/process-manager.sh status

# 3. Iniciar monitoramento (opcional)
./scripts/health-monitor.sh start
```

### 🔧 DESENVOLVIMENTO DIÁRIO

#### Iniciar Trabalho
```bash
# Verificar se não há processos órfãos
./scripts/process-manager.sh cleanup

# Iniciar sistema
./scripts/process-manager.sh start

# Verificar saúde
./scripts/process-manager.sh health
```

#### Durante o Desenvolvimento
```bash
# Reiniciar após mudanças
./scripts/process-manager.sh restart

# Verificar logs em caso de problemas
tail -f logs/backend.log
tail -f logs/frontend.log
```

#### Finalizar Trabalho
```bash
# Parar todos os processos
./scripts/process-manager.sh stop

# Verificar se tudo foi parado
./scripts/process-manager.sh status
```

### 🚨 RESOLUÇÃO DE PROBLEMAS COMUNS

#### Problema: "Porta já está em uso"
```bash
# Solução 1: Limpeza completa
./scripts/process-manager.sh cleanup

# Solução 2: Verificar processos órfãos
lsof -ti :5001 :5173 | xargs kill -9

# Solução 3: Reiniciar sistema
./scripts/process-manager.sh restart
```

#### Problema: "Backend não responde"
```bash
# Verificar logs
tail -50 logs/backend.log

# Verificar processo
./scripts/process-manager.sh status

# Reiniciar apenas backend
./scripts/process-manager.sh stop
./scripts/process-manager.sh start
```

#### Problema: "Frontend não carrega"
```bash
# Verificar se Vite está rodando
curl http://localhost:5173

# Verificar logs
tail -50 logs/frontend.log

# Limpar cache e reiniciar
rm -rf node_modules/.vite
./scripts/process-manager.sh restart
```

---

## 🏭 PROCEDIMENTOS DE PRODUÇÃO

### 🚀 DEPLOY INICIAL

```bash
# 1. Configurar ambiente
export PRODUCTION_ENV=production
export GIT_REPO=git@github.com:EzequielRibeiroSilva/ssesmt.git

# 2. Deploy inicial
sudo ./scripts/production-manager.sh deploy

# 3. Verificar saúde
./scripts/production-manager.sh health

# 4. Iniciar monitoramento
./scripts/health-monitor.sh start
```

### 🔄 ATUALIZAÇÕES DE PRODUÇÃO

```bash
# 1. Backup automático antes da atualização
sudo ./scripts/production-manager.sh backup

# 2. Deploy com zero downtime
sudo ./scripts/production-manager.sh deploy

# 3. Verificar se deploy foi bem-sucedido
./scripts/production-manager.sh health

# 4. Em caso de problemas, rollback automático
sudo ./scripts/production-manager.sh rollback
```

### 📊 MONITORAMENTO DE PRODUÇÃO

```bash
# Status completo
./scripts/production-manager.sh status

# Logs em tempo real
./scripts/production-manager.sh logs all

# Métricas de performance
./scripts/health-monitor.sh report

# Verificação de saúde
./scripts/production-manager.sh health
```

---

## 🔍 MONITORAMENTO E ALERTAS

### 📈 Métricas Monitoradas

- **CPU Usage:** Threshold 80%
- **Memory Usage:** Threshold 500MB
- **Response Time:** Threshold 5000ms
- **Disk Usage:** Threshold 85%
- **Process Health:** Verificação contínua
- **Orphan Processes:** Detecção automática

### 🚨 Tipos de Alertas

1. **HIGH_CPU:** Uso excessivo de CPU
2. **HIGH_MEMORY:** Uso excessivo de memória
3. **SLOW_RESPONSE:** Tempo de resposta alto
4. **ORPHAN_PROCESSES:** Processos órfãos detectados
5. **CRITICAL:** Falha crítica do sistema
6. **RECOVERY:** Recuperação automática executada

### 📧 Configuração de Alertas

```bash
# Configurar email de alertas
export ALERT_EMAIL="admin@ssesmt.com.br"

# Configurar webhook (Slack, Discord, etc.)
export ALERT_WEBHOOK="https://hooks.slack.com/services/..."

# Iniciar monitoramento com alertas
./scripts/health-monitor.sh start
```

---

## 🔧 TROUBLESHOOTING

### 🚨 PROBLEMAS CRÍTICOS

#### Sistema Não Inicia
```bash
# 1. Verificar pré-requisitos
node --version
npm --version

# 2. Limpeza completa
./scripts/process-manager.sh cleanup

# 3. Verificar dependências
npm install
cd backend && npm install

# 4. Tentar iniciar
./scripts/process-manager.sh start
```

#### Processos Órfãos Persistentes
```bash
# 1. Identificar processos
ps aux | grep -E "node|vite|nodemon"

# 2. Matar por nome
pkill -f "node.*server.js"
pkill -f "vite"

# 3. Matar por porta
lsof -ti :5001 :5173 | xargs kill -9

# 4. Limpeza completa
./scripts/process-manager.sh cleanup
```

#### Falha de Conectividade
```bash
# 1. Verificar CORS
curl -H "Origin: http://localhost:5173" http://localhost:5001/api/units

# 2. Verificar configurações
grep -r "5174" . --exclude-dir=node_modules

# 3. Verificar .env
cat .env
cat backend/.env

# 4. Reiniciar com limpeza
./scripts/process-manager.sh restart
```

### 📋 CHECKLIST DE DIAGNÓSTICO

- [ ] Verificar se Node.js está instalado
- [ ] Verificar se dependências estão instaladas
- [ ] Verificar se portas estão livres
- [ ] Verificar configurações de .env
- [ ] Verificar logs de erro
- [ ] Verificar processos órfãos
- [ ] Verificar conectividade de rede
- [ ] Verificar permissões de arquivo

---

## 💾 BACKUP E RECOVERY

### 🔄 BACKUP AUTOMÁTICO

```bash
# Backup completo (desenvolvimento)
./scripts/process-manager.sh backup

# Backup de produção
sudo ./scripts/production-manager.sh backup
```

### 📦 Conteúdo do Backup

- **Código fonte** (tar.gz)
- **Banco de dados** (SQL dump)
- **Configurações** (.env, configs)
- **Logs** (últimos 7 dias)
- **Manifesto** (metadados do backup)

### 🔙 RECOVERY

```bash
# Recovery automático (produção)
sudo ./scripts/production-manager.sh rollback

# Recovery manual
tar -xzf backup_file.tar.gz
# Restaurar manualmente conforme necessário
```

---

## ✅ CHECKLIST DE OPERAÇÕES

### 🌅 INÍCIO DO DIA (DESENVOLVIMENTO)
- [ ] Executar `./scripts/process-manager.sh cleanup`
- [ ] Executar `./scripts/process-manager.sh start`
- [ ] Verificar `./scripts/process-manager.sh status`
- [ ] Testar conectividade frontend/backend

### 🌙 FIM DO DIA (DESENVOLVIMENTO)
- [ ] Executar `./scripts/process-manager.sh stop`
- [ ] Verificar se todos os processos pararam
- [ ] Commit das alterações no Git

### 🚀 DEPLOY DE PRODUÇÃO
- [ ] Executar backup: `sudo ./scripts/production-manager.sh backup`
- [ ] Executar deploy: `sudo ./scripts/production-manager.sh deploy`
- [ ] Verificar saúde: `./scripts/production-manager.sh health`
- [ ] Monitorar logs por 10 minutos
- [ ] Testar funcionalidades críticas

### 🔍 MONITORAMENTO SEMANAL
- [ ] Verificar relatório de saúde: `./scripts/health-monitor.sh report`
- [ ] Analisar métricas de performance
- [ ] Limpar logs antigos
- [ ] Verificar espaço em disco
- [ ] Testar procedimentos de backup/recovery

---

## 📞 CONTATOS DE EMERGÊNCIA

- **Desenvolvedor Principal:** Ezequiel Ribeiro
- **Email de Alertas:** admin@ssesmt.com.br
- **Repositório:** https://github.com/EzequielRibeiroSilva/ssesmt

---

## 📝 NOTAS IMPORTANTES

⚠️ **NUNCA** inicie os serviços manualmente com `npm run dev` - sempre use os scripts de gerenciamento

⚠️ **SEMPRE** execute limpeza antes de iniciar se houver problemas de porta

⚠️ **SEMPRE** verifique o status após iniciar/parar serviços

⚠️ **SEMPRE** faça backup antes de deploy em produção

✅ **SEMPRE** use o process-manager para desenvolvimento

✅ **SEMPRE** use o production-manager para produção

✅ **SEMPRE** monitore a saúde do sistema com health-monitor
