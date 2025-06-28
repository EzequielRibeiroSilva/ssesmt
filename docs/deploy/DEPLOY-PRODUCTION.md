# Deploy em Produção - SSESMT

## Problemas Corrigidos

1. **IP inconsistente**: Corrigido IP do frontend de `147.93.146.61` para `143.198.231.202`
2. **Configuração do Vite**: Ajustado caminho de carregamento das variáveis de ambiente
3. **Portas**: Padronizado uso da porta 5173 para frontend em todos os ambientes
4. **CORS**: Atualizado para incluir o IP correto do servidor

## Instruções para Deploy

### 1. Conectar ao servidor
```bash
ssh usuario@143.198.231.202
cd /caminho/para/ssesmt
```

### 2. Parar containers atuais
```bash
docker-compose down
```

### 3. Fazer backup do .env atual (opcional)
```bash
cp .env .env.backup.$(date +%Y%m%d_%H%M%S)
```

### 4. Configurar ambiente de produção
```bash
# Copiar configurações de produção
cp .env.production .env

# Definir variável de ambiente
export NODE_ENV=production
```

### 5. Limpar cache e reconstruir
```bash
# Limpar cache do Docker
docker system prune -f

# Remover node_modules do frontend para instalação limpa
rm -rf frontend/node_modules
rm -f frontend/package-lock.json

# Reconstruir containers
docker-compose build --no-cache frontend
```

### 6. Iniciar em produção
```bash
NODE_ENV=production docker-compose up -d
```

### 7. Verificar status
```bash
# Ver status dos containers
docker-compose ps

# Ver logs do frontend
docker-compose logs -f frontend

# Testar acesso
curl http://143.198.231.202:5173
```

## URLs de Acesso

- **Frontend**: http://143.198.231.202:5173
- **Backend**: http://143.198.231.202:5002
- **API**: http://143.198.231.202:5002/api

## Troubleshooting

### Se o frontend não carregar:
```bash
# Verificar logs detalhados
docker-compose logs frontend

# Entrar no container para debug
docker-compose exec frontend sh

# Dentro do container, verificar instalação
npm list
npx vite --version
```

### Se houver erro de módulos:
```bash
# Parar containers
docker-compose down

# Remover volumes
docker-compose down -v

# Reconstruir do zero
docker-compose build --no-cache
NODE_ENV=production docker-compose up -d
```

## Script Automatizado

Use o script `switch-to-production.sh` para automatizar o processo:

```bash
chmod +x switch-to-production.sh
./switch-to-production.sh
```
