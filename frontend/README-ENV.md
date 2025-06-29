# Configuração de Ambiente - Frontend SSESMT

Este documento explica como configurar e usar os diferentes ambientes no frontend do SSESMT.

## Arquivos de Configuração

### `.env` (Padrão)
Arquivo de configuração padrão usado como fallback.
- **API URL**: `http://localhost:5002/api`
- **Ambiente**: Development

### `.env.development` (Desenvolvimento)
Configuração para desenvolvimento local.
- **API URL**: `http://localhost:5002/api`
- **Debug**: Habilitado
- **Cache**: Desabilitado

### `.env.production` (Produção)
Configuração para servidor de produção.
- **API URL**: `https://app.ssesmt.com.br/api`
- **Debug**: Desabilitado
- **Cache**: Habilitado

## Scripts Disponíveis

### Desenvolvimento (Localhost)
```bash
npm run dev:local
# ou
npm run start:local
```

### Produção (Servidor)
```bash
npm run dev:server
# ou
npm run start:server
```

### Build
```bash
# Build para desenvolvimento
npm run build:dev

# Build para produção
npm run build:prod
```

## Como Trocar Entre Ambientes

### Método 1: Scripts NPM
Use os scripts específicos para cada ambiente:
- `dev:local` - Desenvolvimento com localhost
- `dev:server` - Desenvolvimento com servidor remoto

### Método 2: Variável de Ambiente
```bash
# Para localhost
NODE_ENV=development npm run dev

# Para servidor
NODE_ENV=production npm run dev
```

### Método 3: Configuração Manual
Edite o arquivo `.env` e altere a variável `VITE_API_URL`:
```env
# Para localhost
VITE_API_URL=http://localhost:5002/api

# Para servidor
VITE_API_URL=https://app.ssesmt.com.br/api
```

## Configuração Avançada

O arquivo `env-config.js` centraliza todas as configurações e permite:
- Detecção automática do ambiente
- Configurações específicas por ambiente
- Funções para trocar entre localhost e servidor
- Logs de debug em desenvolvimento

## Variáveis Disponíveis

- `VITE_API_URL` - URL da API
- `VITE_NODE_ENV` - Ambiente (development/production)
- `VITE_DEBUG` - Habilitar debug (true/false)
- `VITE_LOG_LEVEL` - Nível de log (debug/info/error)
- `VITE_CACHE_ENABLED` - Habilitar cache (true/false)
- `VITE_HMR_PORT` - Porta do Hot Module Reload
- `VITE_DEV_PORT` - Porta do servidor de desenvolvimento

## Troubleshooting

### Problema: API não responde
1. Verifique se o backend está rodando na porta correta
2. Confirme a URL da API no arquivo `.env`
3. Verifique se não há bloqueio de CORS

### Problema: Mudança de ambiente não funciona
1. Pare o servidor de desenvolvimento
2. Limpe o cache: `rm -rf node_modules/.vite`
3. Reinicie com o script correto

### Problema: Variáveis não carregam
1. Certifique-se que as variáveis começam com `VITE_`
2. Reinicie o servidor de desenvolvimento
3. Verifique se o arquivo `.env` está na raiz do frontend
