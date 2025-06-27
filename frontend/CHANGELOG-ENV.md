# Changelog - Configuração de Ambiente Frontend

## 📅 Data: 27/06/2025

### ✨ Novas Funcionalidades

#### 🔧 Sistema de Configuração de Ambiente
- **Arquivos de ambiente criados:**
  - `.env` - Configuração padrão (localhost)
  - `.env.development` - Desenvolvimento (localhost)
  - `.env.production` - Produção (servidor 147.93.146.61)
  - `.env.example` - Exemplo de configuração

#### 📦 Configuração Centralizada
- **`env-config.js`** - Arquivo central de configuração
  - Detecção automática do ambiente
  - URLs para localhost e servidor
  - Configurações de debug e cache
  - Funções para troca de ambiente

#### 🎯 Hook Personalizado
- **`useEnvironment.js`** - Hook para gerenciar ambiente
  - Monitoramento de conexão online/offline
  - Funções para trocar entre localhost e servidor
  - Verificação de saúde da API
  - Logs de debug condicionais

#### 🐛 Componente de Debug
- **`EnvironmentDebug.jsx`** - Interface visual para debug
  - Exibição de informações do ambiente atual
  - Botões para trocar entre localhost e servidor
  - Status da API e conectividade
  - Visível apenas em modo desenvolvimento

### 🔄 Alterações em Arquivos Existentes

#### `src/services/api.js`
- Integração com nova configuração de ambiente
- Uso de `config.DEBUG` em vez de `process.env.NODE_ENV`
- Importação do arquivo de configuração centralizado

#### `vite.config.js`
- Suporte para carregamento de variáveis por modo
- Configuração de `envPrefix` e `envDir`
- Definição de variáveis globais para o cliente

#### `package.json`
- **Novos scripts adicionados:**
  - `dev:local` - Desenvolvimento com localhost
  - `dev:server` - Desenvolvimento com servidor
  - `start:local` - Iniciar com localhost
  - `start:server` - Iniciar com servidor
  - `build:dev` - Build para desenvolvimento
  - `build:prod` - Build para produção

#### `App.jsx`
- Importação e uso do componente `EnvironmentDebug`

#### `.gitignore`
- Permissão para arquivos de ambiente do frontend
- Ignorar backups de ambiente (`.env.backup.*`)

### 🛠️ Scripts e Utilitários

#### `switch-env.ps1`
- Script PowerShell para troca de ambiente
- Backup automático do arquivo atual
- Interface amigável com cores
- Suporte para múltiplos aliases (local/dev, server/prod)

#### `test-env.ps1`
- Script de verificação da configuração
- Teste de arquivos e scripts
- Resumo de comandos disponíveis

### 📚 Documentação

#### `README-ENV.md`
- Guia completo de configuração de ambiente
- Instruções de uso dos scripts
- Troubleshooting comum
- Lista de variáveis disponíveis

### 🔧 Variáveis de Ambiente Disponíveis

- `VITE_API_URL` - URL da API
- `VITE_NODE_ENV` - Ambiente (development/production)
- `VITE_DEBUG` - Habilitar debug (true/false)
- `VITE_LOG_LEVEL` - Nível de log (debug/info/error)
- `VITE_CACHE_ENABLED` - Habilitar cache (true/false)
- `VITE_HMR_PORT` - Porta do Hot Module Reload
- `VITE_DEV_PORT` - Porta do servidor de desenvolvimento

### 🚀 Como Usar

#### Troca Rápida de Ambiente
```bash
# Para localhost
npm run dev:local

# Para servidor
npm run dev:server
```

#### Usando Script PowerShell
```powershell
# Para localhost
.\switch-env.ps1 local

# Para servidor
.\switch-env.ps1 server
```

#### Configuração Manual
Edite o arquivo `.env` e altere `VITE_API_URL`:
- Localhost: `http://localhost:5001/api`
- Servidor: `http://147.93.146.61:5001/api`

### 🎯 Benefícios

1. **Facilidade de Troca**: Scripts automatizados para alternar entre ambientes
2. **Debug Visual**: Componente que mostra o ambiente atual em desenvolvimento
3. **Configuração Centralizada**: Um local para todas as configurações
4. **Backup Automático**: Preservação de configurações anteriores
5. **Documentação Completa**: Guias e exemplos para facilitar o uso

### 🔍 Próximos Passos

1. Testar a troca entre ambientes
2. Verificar se as APIs respondem corretamente
3. Confirmar que o componente de debug aparece em desenvolvimento
4. Validar que os builds funcionam para ambos os ambientes
