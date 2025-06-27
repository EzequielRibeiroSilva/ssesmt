# 🐳 Sistema Docker Unificado - SSESMT

## ✅ Modificações Realizadas

O projeto agora usa um sistema **unificado** que funciona tanto para desenvolvimento quanto para produção:

### 📁 Arquivos Principais
- `docker-compose.yml` - Arquivo único (substitui o antigo `docker-compose.dev.yml`)
- `.env` - Configurações ativas
- `.env.example` - Template para desenvolvimento  
- `.env.production` - Template para produção
- `switch-environment.ps1` - Script para alternar ambientes

### 🔧 Controle por NODE_ENV

**Tudo é controlado pela variável `NODE_ENV` no arquivo `.env`:**

- `NODE_ENV=development` → Modo desenvolvimento (hot reload, volumes montados)
- `NODE_ENV=production` → Modo produção (build otimizado, sem hot reload)

## 🚀 Como Usar

### Para Desenvolvimento (sua máquina)
```powershell
# Configurar para desenvolvimento
.\switch-environment.ps1 dev

# Iniciar containers
.\iniciar-docker.ps1
```

### Para Produção (VPS)
```powershell
# Configurar para produção
.\switch-environment.ps1 prod

# Editar configurações importantes
notepad .env

# Iniciar containers
.\iniciar-docker.ps1
```

## 📋 Variáveis Importantes

### Desenvolvimento (.env)
```env
NODE_ENV=development
BACKEND_PORT=5002
FRONTEND_PORT=5173
JWT_SECRET=chave-desenvolvimento
```

### Produção (.env)
```env
NODE_ENV=production
BACKEND_PORT=5002
FRONTEND_PORT=3000
JWT_SECRET=CHAVE_SUPER_SEGURA_PRODUCAO
DB_PASSWORD=SENHA_FORTE_POSTGRES
CORS_ORIGIN=https://seu-dominio.com
```

## 🔄 Comandos Úteis

```powershell
# Alternar ambientes
.\switch-environment.ps1 dev    # Desenvolvimento
.\switch-environment.ps1 prod   # Produção

# Gerenciar containers
.\docker-manager.ps1 start      # Iniciar
.\docker-manager.ps1 stop       # Parar
.\docker-manager.ps1 restart    # Reiniciar
.\docker-manager.ps1 logs       # Ver logs
.\docker-manager.ps1 status     # Ver status

# Build e manutenção
.\docker-manager.ps1 build      # Build das imagens
.\docker-manager.ps1 clean      # Limpar ambiente
```

## ⚡ Principais Melhorias

1. **Simplicidade**: Apenas um `docker-compose.yml`
2. **Controle por ENV**: Tudo controlado por `NODE_ENV`
3. **Fácil troca**: Script automatizado para alternar ambientes
4. **Menos arquivos**: Removido `docker-compose.dev.yml`
5. **Mais flexível**: Configurações por variáveis de ambiente

## 🔒 Segurança em Produção

**IMPORTANTE**: Antes de usar em produção, configure:

1. **JWT_SECRET**: Gere uma chave segura
   ```bash
   openssl rand -base64 64
   ```

2. **DB_PASSWORD**: Use uma senha forte
   ```bash
   openssl rand -base64 32
   ```

3. **CORS_ORIGIN**: Configure apenas seus domínios
   ```env
   CORS_ORIGIN=https://seu-dominio.com
   ```

## 📝 Notas

- O sistema detecta automaticamente o ambiente pelo `NODE_ENV`
- Em desenvolvimento: hot reload ativo, volumes montados
- Em produção: build otimizado, código copiado para container
- PostgreSQL é usado em ambos os ambientes
- Todos os scripts foram atualizados para usar `docker-compose.yml`

## 🎯 Resultado

Agora você tem um sistema **mais simples e flexível** que:
- ✅ Funciona tanto para desenvolvimento quanto produção
- ✅ Usa apenas um arquivo `docker-compose.yml`
- ✅ É controlado pela variável `NODE_ENV`
- ✅ Permite troca fácil entre ambientes
- ✅ Mantém todas as funcionalidades anteriores
