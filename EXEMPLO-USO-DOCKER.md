# 📖 Exemplo de Uso - Docker SSESMT

Este documento mostra exemplos práticos de como usar a configuração Docker do SSESMT.

## 🚀 Cenário 1: Primeiro Uso (Desenvolvedor)

```powershell
# 1. Clone o repositório (se ainda não fez)
git clone https://github.com/EzequielRibeiroSilva/ssesmt.git
cd ssesmt

# 2. Configuração inicial automática
.\start-docker.ps1

# 3. Escolha "1" para desenvolvimento
# O script irá:
# - Criar arquivo .env
# - Fazer build das imagens
# - Iniciar com hot reload

# 4. Acesse: http://localhost:5173
```

## 🏭 Cenário 2: Ambiente de Produção

```powershell
# 1. Configure variáveis de produção
copy .env.example .env
notepad .env  # Configure JWT_SECRET e outras variáveis

# 2. Inicie em modo produção
.\docker-manager.ps1 setup
.\docker-manager.ps1 start

# 3. Acesse: http://localhost:3000
```

## 🔧 Cenário 3: Desenvolvimento Diário

```powershell
# Manhã - Iniciar trabalho
.\docker-manager.ps1 dev

# Durante o dia - Ver logs se necessário
.\docker-manager.ps1 logs backend
.\docker-manager.ps1 logs frontend

# Fim do dia - Parar tudo
.\docker-manager.ps1 dev-stop
```

## 🐛 Cenário 4: Solução de Problemas

```powershell
# 1. Verificar status
.\docker-manager.ps1 status

# 2. Ver logs detalhados
.\docker-manager.ps1 logs

# 3. Testar conectividade
.\test-docker.ps1

# 4. Se necessário, rebuild
.\docker-manager.ps1 rebuild

# 5. Reset completo (último recurso)
.\docker-manager.ps1 clean
.\docker-manager.ps1 setup
```

## 💾 Cenário 5: Backup e Manutenção

```powershell
# Fazer backup manual
.\docker-manager.ps1 backup

# Ver containers rodando
docker ps

# Ver uso de recursos
docker stats

# Limpar imagens antigas (cuidado!)
docker system prune
```

## 🔄 Cenário 6: Atualizações de Código

### Para Desenvolvimento (Hot Reload)
```powershell
# Não precisa fazer nada!
# Suas mudanças aparecem automaticamente
# Frontend: Vite hot reload
# Backend: Nodemon restart automático
```

### Para Produção
```powershell
# 1. Parar serviços
.\docker-manager.ps1 stop

# 2. Rebuild com novo código
.\docker-manager.ps1 rebuild

# 3. Reiniciar
.\docker-manager.ps1 start
```

## 🌐 Cenário 7: Deploy em Servidor

```powershell
# 1. No servidor, configure variáveis
copy .env.example .env
# Edite .env com configurações de produção

# 2. Configure domínio no nginx.conf se necessário
# 3. Configure SSL se necessário

# 4. Inicie
.\docker-manager.ps1 setup
.\docker-manager.ps1 start

# 5. Configure firewall para portas 80/443
```

## 📊 Cenário 8: Monitoramento

```powershell
# Ver logs em tempo real
.\docker-manager.ps1 logs

# Ver status dos containers
.\docker-manager.ps1 status

# Testar se tudo está funcionando
.\test-docker.ps1

# Ver uso de recursos
docker stats
```

## 🔐 Cenário 9: Configuração de Segurança

### Arquivo .env para Produção
```env
# Segurança
JWT_SECRET=uma-chave-muito-longa-e-aleatoria-para-producao-123456789

# Email para notificações
EMAIL_HOST=smtp.gmail.com
EMAIL_USER=sistema@suaempresa.com
EMAIL_PASS=senha-de-app-gmail
EMAIL_FROM=SSESMT Sistema <sistema@suaempresa.com>

# Backup automático
BACKUP_EMAIL=backup@suaempresa.com

# Monitoramento
SENTRY_DSN=https://sua-chave@sentry.io/projeto

# CORS para seu domínio
CORS_ORIGIN=https://ssesmt.suaempresa.com,https://www.suaempresa.com
```

## 🚨 Cenário 10: Recuperação de Desastre

```powershell
# 1. Parar tudo
.\docker-manager.ps1 stop

# 2. Backup dos volumes (se possível)
docker run --rm -v ssesmt_backend_data:/data -v ${PWD}:/backup alpine tar czf /backup/backup-volumes.tar.gz /data

# 3. Limpar ambiente
.\docker-manager.ps1 clean

# 4. Restaurar configuração
.\docker-manager.ps1 setup

# 5. Restaurar dados (se necessário)
# Copiar backup do banco para o volume

# 6. Reiniciar
.\docker-manager.ps1 start
```

## 📝 Comandos Úteis Extras

```powershell
# Entrar no container do backend
docker exec -it ssesmt-backend sh

# Entrar no container do frontend
docker exec -it ssesmt-frontend sh

# Ver logs de um container específico
docker logs -f ssesmt-backend

# Copiar arquivo do container
docker cp ssesmt-backend:/app/database.sqlite ./backup-db.sqlite

# Ver volumes criados
docker volume ls | findstr ssesmt

# Ver redes criadas
docker network ls | findstr ssesmt
```

## 🎯 Dicas Importantes

1. **Sempre configure o JWT_SECRET** em produção
2. **Use modo dev** para desenvolvimento (hot reload)
3. **Use modo produção** para testes finais e deploy
4. **Faça backup regular** do banco de dados
5. **Configure monitoramento** com Sentry em produção
6. **Use HTTPS** em produção (configure SSL)
7. **Configure firewall** adequadamente
8. **Monitore logs** regularmente

---

**💡 Lembre-se: Este é um exemplo completo de configuração Docker para o SSESMT. Adapte conforme suas necessidades específicas!**
