# 🚀 SSESMT Docker - Início Rápido

## ⚡ Inicialização em 3 Passos

### 1. Configuração Automática
```powershell
# Execute o script de inicialização
.\start-docker.ps1
```

### 2. Escolha o Modo
- **Desenvolvimento**: Hot reload, logs visíveis
- **Produção**: Otimizado, estável

### 3. Acesse a Aplicação
- **Frontend**: http://localhost:3000 (produção) ou http://localhost:5173 (dev)
- **Backend**: http://localhost:5002

## 🛠️ Comandos Essenciais

```powershell
# Iniciar (produção)
.\docker-manager.ps1 start

# Iniciar (desenvolvimento)
.\docker-manager.ps1 dev

# Ver logs
.\docker-manager.ps1 logs

# Parar tudo
.\docker-manager.ps1 stop

# Status dos containers
.\docker-manager.ps1 status

# Ajuda completa
.\docker-manager.ps1 help
```

## 📁 Arquivos Criados

- `Dockerfile.backend` - Container do backend Node.js
- `Dockerfile.frontend` - Container do frontend React
- `docker-compose.yml` - Configuração de produção
- `docker-compose.dev.yml` - Configuração de desenvolvimento
- `nginx.conf` - Configuração do servidor web
- `.env.example` - Variáveis de ambiente
- `docker-manager.ps1` - Script de gerenciamento
- `start-docker.ps1` - Script de inicialização rápida

## ⚙️ Configuração Importante

Edite o arquivo `.env` e configure:

```env
# OBRIGATÓRIO - Mude em produção!
JWT_SECRET=sua-chave-super-secreta-aqui

# OPCIONAL - Para notificações por email
EMAIL_HOST=smtp.gmail.com
EMAIL_USER=seu-email@gmail.com
EMAIL_PASS=sua-senha-de-app
```

## 🔧 Solução de Problemas

### Porta em uso
```powershell
# Verificar o que está usando a porta
netstat -ano | findstr :3000
netstat -ano | findstr :5002
```

### Erro de permissão
```powershell
# Execute como administrador
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Container não inicia
```powershell
# Ver logs detalhados
.\docker-manager.ps1 logs backend
.\docker-manager.ps1 logs frontend
```

### Reset completo
```powershell
# Limpar tudo e recomeçar
.\docker-manager.ps1 clean
.\docker-manager.ps1 setup
.\docker-manager.ps1 start
```

## 📊 Recursos Incluídos

✅ **Backend Node.js** com Express e SQLite  
✅ **Frontend React** com Vite e Tailwind  
✅ **Nginx** como proxy reverso  
✅ **Redis** para cache (opcional)  
✅ **Hot reload** em desenvolvimento  
✅ **Health checks** automáticos  
✅ **Volumes persistentes** para dados  
✅ **Backup automático** do banco  
✅ **Logs centralizados**  
✅ **Configuração de segurança**  

## 🎯 Próximos Passos

1. **Configure o .env** com suas credenciais
2. **Teste a aplicação** nos dois modos
3. **Configure backup em nuvem** (opcional)
4. **Configure monitoramento** com Sentry (opcional)
5. **Configure SSL** para produção

## 📞 Suporte

Para problemas ou dúvidas:
1. Verifique os logs: `.\docker-manager.ps1 logs`
2. Consulte o README-DOCKER.md completo
3. Verifique se o Docker Desktop está rodando

---

**🎉 Pronto! Seu SSESMT está rodando com Docker!**
