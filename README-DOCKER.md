# 🐳 SSESMT - Configuração Docker

Este guia explica como configurar e executar o sistema SSESMT usando Docker.

## 📋 Pré-requisitos

- **Docker Desktop** instalado e funcionando
- **Git** para clonar o repositório
- **PowerShell** (Windows) ou **Bash** (Linux/Mac)

### Instalação do Docker Desktop

1. Baixe o Docker Desktop: https://www.docker.com/products/docker-desktop
2. Instale seguindo as instruções do seu sistema operacional
3. Inicie o Docker Desktop e aguarde até estar funcionando

## 🚀 Configuração Inicial

### 1. Clone o Repositório (se ainda não fez)

```bash
git clone https://github.com/EzequielRibeiroSilva/ssesmt.git
cd ssesmt
```

### 2. Configuração das Variáveis de Ambiente

```powershell
# Copie o arquivo de exemplo
copy .env.example .env

# Edite o arquivo .env com suas configurações
notepad .env
```

**Configurações obrigatórias no .env:**
- `JWT_SECRET`: Chave secreta para autenticação (mude em produção!)

**Configurações opcionais:**
- Configurações de email para notificações
- Sentry para monitoramento de erros
- Configurações de backup em nuvem

### 3. Configuração Inicial Automática

```powershell
# Execute o script de configuração
.\docker-manager.ps1 setup
```

## 🎯 Comandos Principais

### Usando o Script PowerShell (Recomendado)

```powershell
# Iniciar todos os serviços
.\docker-manager.ps1 start

# Parar todos os serviços
.\docker-manager.ps1 stop

# Reiniciar serviços
.\docker-manager.ps1 restart

# Ver logs
.\docker-manager.ps1 logs

# Ver logs de um serviço específico
.\docker-manager.ps1 logs backend
.\docker-manager.ps1 logs frontend

# Ver status dos containers
.\docker-manager.ps1 status

# Fazer backup do banco
.\docker-manager.ps1 backup

# Rebuild completo
.\docker-manager.ps1 rebuild

# Limpar ambiente (cuidado!)
.\docker-manager.ps1 clean

# Ver ajuda
.\docker-manager.ps1 help
```

### Usando Docker Compose Diretamente

```bash
# Iniciar serviços
docker-compose up -d

# Parar serviços
docker-compose down

# Ver logs
docker-compose logs -f

# Rebuild
docker-compose build --no-cache

# Status
docker-compose ps
```

## 🌐 Acessando a Aplicação

Após iniciar os serviços:

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5002
- **Redis** (se habilitado): localhost:6379

## 📊 Serviços Incluídos

### Backend (Node.js)
- **Porta**: 5002
- **Tecnologias**: Express.js, Sequelize, SQLite
- **Recursos**: API REST, autenticação JWT, backup automático

### Frontend (React/Vite)
- **Porta**: 3000 (via Nginx)
- **Tecnologias**: React, Vite, Tailwind CSS
- **Recursos**: SPA otimizada, proxy para API

### Redis (Opcional)
- **Porta**: 6379
- **Uso**: Cache e sessões
- **Benefícios**: Melhor performance

## 🔧 Configurações Avançadas

### Variáveis de Ambiente Importantes

```env
# Segurança
JWT_SECRET=sua-chave-super-secreta-aqui

# Email (opcional)
EMAIL_HOST=smtp.gmail.com
EMAIL_USER=seu-email@gmail.com
EMAIL_PASS=sua-senha-de-app

# Monitoramento (opcional)
SENTRY_DSN=https://sua-chave@sentry.io/projeto

# CORS
CORS_ORIGIN=http://localhost:3000,https://seu-dominio.com
```

### Volumes Persistentes

Os seguintes dados são persistidos:

- **backend_data**: Banco de dados SQLite
- **backend_uploads**: Arquivos enviados
- **backend_backups**: Backups automáticos
- **backend_logs**: Logs da aplicação
- **redis_data**: Cache do Redis

### Backup e Restauração

```powershell
# Criar backup
.\docker-manager.ps1 backup

# Backups são salvos em: backend_backups volume
# Para acessar: docker-compose exec backend ls /app/backups
```

## 🐛 Solução de Problemas

### Problemas Comuns

1. **Porta já em uso**
   ```bash
   # Verificar o que está usando a porta
   netstat -ano | findstr :3000
   netstat -ano | findstr :5002
   ```

2. **Erro de permissão no Windows**
   ```powershell
   # Execute como administrador
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```

3. **Container não inicia**
   ```bash
   # Ver logs detalhados
   docker-compose logs backend
   docker-compose logs frontend
   ```

4. **Erro de build**
   ```bash
   # Limpar cache e rebuild
   docker-compose build --no-cache
   ```

### Logs e Monitoramento

```bash
# Logs em tempo real
docker-compose logs -f

# Logs de um serviço específico
docker-compose logs -f backend

# Status dos containers
docker-compose ps

# Uso de recursos
docker stats
```

### Reset Completo

```powershell
# Parar tudo e limpar
.\docker-manager.ps1 clean

# Rebuild completo
.\docker-manager.ps1 setup
.\docker-manager.ps1 start
```

## 🔒 Segurança

### Configurações de Produção

1. **Mude o JWT_SECRET** para uma chave forte
2. **Configure HTTPS** com certificados SSL
3. **Use um banco PostgreSQL** para produção
4. **Configure backup em nuvem** (AWS S3 ou Google Cloud)
5. **Ative monitoramento** com Sentry

### Firewall e Rede

- O Docker cria uma rede isolada para os containers
- Apenas as portas 3000 e 5002 são expostas
- Configure seu firewall conforme necessário

## 📞 Suporte

Se encontrar problemas:

1. Verifique os logs: `.\docker-manager.ps1 logs`
2. Verifique o status: `.\docker-manager.ps1 status`
3. Tente um rebuild: `.\docker-manager.ps1 rebuild`
4. Consulte a documentação do Docker

## 🎉 Pronto!

Seu sistema SSESMT está rodando com Docker! 🚀

Para desenvolvimento, você pode continuar editando os arquivos normalmente. O Docker irá refletir as mudanças automaticamente (hot reload no frontend).
