# 🚀 Sistema de Deploy Automático - SSESMT

## 📋 Visão Geral

Este sistema permite fazer deploy automático do projeto SSESMT no servidor VPS Ubuntu sem Docker, através de comandos locais que executam ações remotas via SSH.

## 🖥️ Informações do Servidor

- **IP**: 147.93.146.61
- **SSH**: root@147.93.146.61
- **Diretório**: /var/www/ssesmt
- **URLs**:
  - Frontend: https://app.ssesmt.com.br/
  - API: https://app.ssesmt.com.br/api/

## 📁 Arquivos do Sistema de Deploy

- `deploy-local.js` - Script principal para executar localmente
- `deploy-server.sh` - Script que executa no servidor
- `setup-deploy.js` - Script de configuração inicial
- `DOCUMENTACAO-SERVIDOR.md` - Documentação completa do servidor
- `package-deploy.json` - Configurações NPM para deploy

## 🛠️ Como Usar

### Opção 1: Menu Interativo (Recomendado)
```bash
node deploy-local.js
```

Isso abrirá um menu com as opções:
1. 🚀 Deploy (atualizar aplicação)
2. 🔄 Rollback (voltar versão anterior)
3. 📊 Status (verificar serviços)
4. 💾 Backup (criar backup manual)
5. 🏥 Health (verificar saúde da app)
6. ❌ Sair

### Opção 2: Comandos Diretos
```bash
# Fazer deploy
node deploy-local.js deploy

# Verificar status
node deploy-local.js status

# Fazer rollback
node deploy-local.js rollback

# Criar backup
node deploy-local.js backup

# Verificar saúde
node deploy-local.js health
```

### Opção 3: Scripts NPM (se configurado)
```bash
npm run deploy
npm run status
npm run rollback
npm run backup
npm run health
```

## 🔧 O que o Deploy Faz

### Deploy Completo (`deploy`)
1. ✅ Cria backup automático (código + banco)
2. ✅ Verifica se todos os serviços estão rodando
3. ✅ Atualiza código do repositório Git
4. ✅ Instala/atualiza dependências do backend
5. ✅ Faz build do frontend para produção
6. ✅ Reinicia backend (PM2) e Nginx
7. ✅ Verifica se a aplicação está funcionando
8. ✅ Limpa arquivos antigos

### Rollback (`rollback`)
1. ✅ Encontra o backup mais recente
2. ✅ Para o backend
3. ✅ Restaura código e banco de dados
4. ✅ Reinicia serviços
5. ✅ Verifica funcionamento

### Status (`status`)
- ✅ Mostra status de todos os serviços
- ✅ Exibe informações do PM2
- ✅ Mostra últimos logs

### Backup (`backup`)
- ✅ Cria backup manual do código
- ✅ Cria backup manual do banco de dados
- ✅ Armazena em `/var/backups/ssesmt/`

### Health (`health`)
- ✅ Testa se o backend responde
- ✅ Testa se o frontend carrega
- ✅ Verifica conectividade

## 📊 Comandos de Monitoramento

### Verificar Logs no Servidor
```bash
# Logs do deploy
ssh root@147.93.146.61 "tail -f /var/log/ssesmt-deploy.log"

# Logs do backend
ssh root@147.93.146.61 "pm2 logs ssesmt-backend"

# Logs do Nginx
ssh root@147.93.146.61 "tail -f /var/log/nginx/ssesmt_error.log"

# Status dos serviços
ssh root@147.93.146.61 "systemctl status postgresql nginx redis-server"
```

### Comandos Úteis no Servidor
```bash
# Conectar ao servidor
ssh root@147.93.146.61

# Verificar PM2
pm2 status
pm2 logs ssesmt-backend
pm2 restart ssesmt-backend

# Verificar serviços
systemctl status postgresql nginx redis-server

# Verificar banco
psql -U ssesmt_user -h localhost -d ssesmt

# Verificar Redis
redis-cli ping

# Verificar aplicação
curl http://localhost:5002/api/health
curl http://localhost/
```

## 🔄 Fluxo de Deploy Típico

1. **Desenvolvimento Local**: Faça suas alterações no código
2. **Commit e Push**: Envie para o repositório Git
3. **Deploy**: Execute `node deploy-local.js deploy`
4. **Verificação**: O script automaticamente verifica se tudo funcionou
5. **Rollback** (se necessário): Execute `node deploy-local.js rollback`

## 🚨 Troubleshooting

### Erro de Conexão SSH
- Verifique se o PuTTY está instalado (Windows)
- Verifique se o sshpass está instalado (Linux/Mac)
- Confirme IP, usuário e senha

### Deploy Falha
1. Execute `node deploy-local.js status` para ver o que está errado
2. Verifique logs: `ssh root@147.93.146.61 "tail -f /var/log/ssesmt-deploy.log"`
3. Se necessário, faça rollback: `node deploy-local.js rollback`

### Aplicação Não Responde
1. Verifique status: `node deploy-local.js health`
2. Reinicie serviços: `ssh root@147.93.146.61 "systemctl restart postgresql redis-server nginx && pm2 restart ssesmt-backend"`

### Banco de Dados com Problemas
```bash
# Conectar ao servidor
ssh root@147.93.146.61

# Verificar PostgreSQL
systemctl status postgresql
psql -U ssesmt_user -h localhost -d ssesmt -c "SELECT 1;"

# Se necessário, reiniciar
systemctl restart postgresql
```

## 📁 Estrutura de Backups

Os backups são armazenados em `/var/backups/ssesmt/` com o formato:
- `backup_YYYYMMDD_HHMMSS_code.tar.gz` - Código da aplicação
- `backup_YYYYMMDD_HHMMSS_database.sql` - Banco de dados

O sistema mantém automaticamente os últimos 10 backups.

## 🔐 Segurança

- ✅ Backups automáticos antes de cada deploy
- ✅ Verificação de saúde após deploy
- ✅ Rollback automático em caso de falha
- ✅ Logs detalhados de todas as operações
- ✅ Timeouts para evitar travamentos

## 📞 Suporte

Para problemas ou dúvidas:
1. Consulte a documentação completa em `DOCUMENTACAO-SERVIDOR.md`
2. Verifique os logs de deploy
3. Execute diagnósticos com `node deploy-local.js health`

## 🎯 Exemplo de Uso Completo

```bash
# 1. Verificar status atual
node deploy-local.js status

# 2. Criar backup manual (opcional)
node deploy-local.js backup

# 3. Fazer deploy
node deploy-local.js deploy

# 4. Verificar se tudo funcionou
node deploy-local.js health

# 5. Se algo deu errado, fazer rollback
node deploy-local.js rollback
```

## ✨ Recursos Avançados

- 🔄 **Auto-rollback**: Se o deploy falhar, volta automaticamente
- 💾 **Backups inteligentes**: Mantém histórico dos últimos 10 deploys
- 🏥 **Health checks**: Verifica se a aplicação está funcionando
- 📊 **Logs detalhados**: Rastreia todas as operações
- 🧹 **Limpeza automática**: Remove arquivos antigos
- ⚡ **Deploy rápido**: Processo otimizado e paralelo

---

**🎉 Sistema de deploy configurado e pronto para uso!**
