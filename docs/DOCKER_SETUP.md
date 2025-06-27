# 🐳 Configuração Docker Unificada - SSESMT

Este projeto usa um sistema unificado de Docker que funciona tanto para **desenvolvimento** quanto para **produção** usando apenas um arquivo `docker-compose.yml`. O ambiente é controlado pela variável `NODE_ENV` no arquivo `.env`.

## 📁 Estrutura de Arquivos

```
├── docker-compose.yml          # Arquivo único para dev e prod
├── Dockerfile.backend          # Multi-stage build (dev/prod)
├── .env                        # Configurações ativas
├── .env.example               # Template para desenvolvimento
├── .env.production            # Template para produção
├── switch-environment.ps1     # Script para alternar ambientes
├── iniciar-docker.ps1         # Script para iniciar containers
└── docker-manager.ps1         # Gerenciador completo
```

## 🚀 Como Usar

### Para Desenvolvimento (Local)

1. **Configurar ambiente de desenvolvimento:**
   ```powershell
   .\switch-environment.ps1 dev
   ```

2. **Iniciar containers:**
   ```powershell
   .\iniciar-docker.ps1
   ```

3. **Acessar aplicação:**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:5002
   - PostgreSQL: localhost:5432
   - Redis: localhost:6379

### Para Produção (VPS)

1. **Configurar ambiente de produção:**
   ```powershell
   .\switch-environment.ps1 prod
   ```

2. **Editar configurações de produção:**
   ```powershell
   notepad .env
   ```
   
   **⚠️ IMPORTANTE:** Configure estas variáveis:
   - `JWT_SECRET` - Chave segura para JWT
   - `DB_PASSWORD` - Senha forte para PostgreSQL
   - `CORS_ORIGIN` - Seus domínios de produção
   - `EMAIL_*` - Configurações de email (se necessário)

3. **Iniciar containers:**
   ```powershell
   .\iniciar-docker.ps1
   ```

## 🔧 Comandos Úteis

### Gerenciamento Básico
```powershell
# Iniciar serviços
.\docker-manager.ps1 start

# Parar serviços
.\docker-manager.ps1 stop

# Reiniciar serviços
.\docker-manager.ps1 restart

# Ver status
.\docker-manager.ps1 status

# Ver logs
.\docker-manager.ps1 logs
.\docker-manager.ps1 logs backend
.\docker-manager.ps1 logs frontend
```

### Build e Manutenção
```powershell
# Fazer build das imagens
.\docker-manager.ps1 build

# Rebuild completo (sem cache)
.\docker-manager.ps1 rebuild

# Backup do banco
.\docker-manager.ps1 backup

# Limpar ambiente
.\docker-manager.ps1 clean
```

## 🔄 Alternando Entre Ambientes

O script `switch-environment.ps1` facilita a troca entre desenvolvimento e produção:

```powershell
# Alternar para desenvolvimento
.\switch-environment.ps1 dev

# Alternar para produção
.\switch-environment.ps1 prod
```

O script automaticamente:
- Faz backup do `.env` atual
- Aplica as configurações do ambiente escolhido
- Mostra um resumo das configurações aplicadas

## 📋 Variáveis de Ambiente Principais

### Controle de Ambiente
- `ENVIRONMENT` - dev ou production
- `NODE_ENV` - development ou production
- `DOCKER_TARGET` - development ou production

### Portas
- `BACKEND_PORT` - Porta do backend (5002)
- `FRONTEND_PORT` - Porta do frontend (5173 dev, 3000 prod)
- `POSTGRES_PORT` - Porta do PostgreSQL (5432)
- `REDIS_PORT` - Porta do Redis (6379)

### Volumes e Comandos
- `BACKEND_VOLUME_SOURCE` - Source do volume backend
- `FRONTEND_VOLUME_SOURCE` - Source do volume frontend
- `BACKEND_COMMAND` - Comando para executar backend
- `FRONTEND_COMMAND` - Comando para executar frontend

## 🔒 Segurança em Produção

### Configurações Obrigatórias
1. **JWT_SECRET**: Gere uma chave segura
   ```bash
   openssl rand -base64 64
   ```

2. **DB_PASSWORD**: Use uma senha forte
   ```bash
   openssl rand -base64 32
   ```

3. **CORS_ORIGIN**: Configure apenas seus domínios
   ```
   CORS_ORIGIN=https://seudominio.com,https://app.seudominio.com
   ```

### Configurações Recomendadas
- Configure email para notificações
- Configure Sentry para monitoramento de erros
- Configure backup automático em nuvem

## 🐛 Troubleshooting

### Problemas Comuns

1. **Erro de permissão:**
   ```powershell
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   ```

2. **Containers não iniciam:**
   ```powershell
   .\docker-manager.ps1 clean
   .\docker-manager.ps1 build
   .\docker-manager.ps1 start
   ```

3. **Problemas de rede:**
   ```powershell
   docker network prune
   ```

4. **Verificar logs:**
   ```powershell
   .\docker-manager.ps1 logs
   ```

## 📝 Notas Importantes

- O sistema agora usa **PostgreSQL** por padrão (não mais SQLite)
- Hot reload funciona apenas em desenvolvimento
- Em produção, o código é copiado para dentro do container
- Volumes persistem dados entre reinicializações
- Use `docker-manager.ps1` para operações avançadas

## 🔄 Migração do Sistema Antigo

Se você estava usando `docker-compose.dev.yml`:
1. Execute `.\switch-environment.ps1 dev`
2. Use `.\iniciar-docker.ps1` normalmente
3. Todos os comandos agora usam `docker-compose.yml`
