# 🔒 Sistema de Backup SSESMT

## 📋 Visão Geral

O Sistema de Backup SSESMT é uma solução completa e automatizada para proteção de dados críticos do sistema de gestão de EPIs. Garante a integridade, disponibilidade e recuperação de dados em caso de falhas ou perdas.

## 🎯 Funcionalidades Principais

### ✅ **Backup Automático**
- **Agendamento**: Execução diária às 02:00 (horário de Brasília)
- **Conteúdo**: Banco de dados completo + arquivos de upload
- **Formato**: SQL dump + JSON estruturado + arquivos originais
- **Compressão**: ZIP para otimização de espaço

### ✅ **Backup Manual**
- **Execução Imediata**: Via dashboard ou API
- **Controle Total**: Administradores podem criar backups a qualquer momento
- **Verificação**: Validação automática de integridade

### ✅ **Monitoramento e Saúde**
- **Dashboard Visual**: Interface completa para administração
- **Métricas em Tempo Real**: Status, saúde do sistema, últimos backups
- **Alertas Inteligentes**: Notificações de problemas ou falhas
- **Logs Detalhados**: Histórico completo de operações

### ✅ **Recuperação de Dados**
- **Verificação de Integridade**: Validação automática de backups
- **Restauração Seletiva**: Recuperação de dados específicos
- **Ferramentas CLI**: Scripts para recuperação via linha de comando

## 🚀 Como Usar

### **1. Dashboard Administrativo**

#### **Acesso**
1. Faça login como usuário **master** (admin@ssesmt.com)
2. No menu lateral, clique em **"Sistema de Backup"**
3. Acesse o dashboard completo de administração

#### **Funcionalidades do Dashboard**

**📊 Métricas Principais**
- **Saúde do Sistema**: Score 0-100 com indicador visual
- **Serviço Automático**: Status ativo/inativo
- **Total de Backups**: Quantidade de backups disponíveis
- **Último Backup**: Idade e status do backup mais recente

**🔧 Controles Administrativos**
- **Criar Backup Manual**: Execução imediata de backup
- **Iniciar/Parar Serviço**: Controle do backup automático
- **Verificar Integridade**: Validação de backups existentes
- **Atualizar Dados**: Refresh das informações

**📋 Abas de Gerenciamento**
1. **Backups**: Lista completa com ações (download, verificar, excluir)
2. **Logs**: Histórico detalhado de atividades
3. **Recuperação**: Ferramentas de restauração (em desenvolvimento)

### **2. API REST**

#### **Endpoints Disponíveis**

```bash
# Status do sistema
GET /api/backup/status

# Saúde do sistema
GET /api/backup/health

# Listar backups
GET /api/backup/list

# Criar backup manual
POST /api/backup/create

# Verificar integridade
POST /api/backup/verify/:backupId

# Download de backup
GET /api/backup/download/:backupId

# Logs do sistema
GET /api/backup/logs?lines=50

# Iniciar serviço automático
POST /api/backup/start

# Parar serviço automático
POST /api/backup/stop
```

#### **Exemplos de Uso**

```bash
# Verificar status
curl -H "Authorization: Bearer TOKEN" \
     http://localhost:5002/api/backup/status

# Criar backup manual
curl -X POST \
     -H "Authorization: Bearer TOKEN" \
     http://localhost:5002/api/backup/create

# Listar backups disponíveis
curl -H "Authorization: Bearer TOKEN" \
     http://localhost:5002/api/backup/list
```

### **3. Ferramentas CLI**

#### **Scripts Disponíveis**

```bash
# Navegar para o diretório do backend
cd backend

# Criar backup manual
node scripts/backup-cli.js create

# Verificar integridade de backup
node scripts/backup-cli.js verify backup-2025-01-06T20-03-56

# Listar todos os backups
node scripts/backup-cli.js list

# Verificar status do sistema
node scripts/backup-cli.js status

# Recuperar dados (em desenvolvimento)
node scripts/recovery-cli.js restore backup-2025-01-06T20-03-56
```

## 📁 Estrutura de Arquivos

### **Localização dos Backups**
```
backend/backups/
├── backup-2025-01-06T20-03-56/
│   ├── database.sql          # Dump completo do banco
│   ├── data.json            # Dados estruturados em JSON
│   ├── uploads/             # Arquivos de upload
│   │   ├── avatars/         # Fotos de perfil
│   │   └── signatures/      # Assinaturas digitais
│   └── metadata.json       # Metadados do backup
└── backup-2025-01-07T02-00-00/
    └── ...
```

### **Conteúdo dos Backups**

**📄 database.sql**
- Dump completo do PostgreSQL
- Estrutura de tabelas + dados
- Compatível com pg_dump/pg_restore

**📄 data.json**
- Dados estruturados em formato JSON
- Facilita análise e recuperação seletiva
- Backup alternativo ao SQL

**📁 uploads/**
- Cópia completa de todos os arquivos
- Preserva estrutura de diretórios
- Inclui avatars e assinaturas

**📄 metadata.json**
- Informações do backup (data, tamanho, checksums)
- Dados para verificação de integridade
- Estatísticas do sistema

## ⚙️ Configuração

### **Variáveis de Ambiente**

```env
# Configuração do banco de dados
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ssesmt
DB_USER=postgres
DB_PASS=sua_senha

# Configuração de backup
BACKUP_RETENTION_DAYS=30        # Retenção de backups (dias)
BACKUP_SCHEDULE=0 2 * * *       # Agendamento (cron format)
BACKUP_COMPRESSION=true         # Compressão ZIP
BACKUP_MAX_SIZE=1GB            # Tamanho máximo por backup
```

### **Agendamento Personalizado**

O backup automático usa formato cron. Exemplos:

```bash
# Diário às 02:00
0 2 * * *

# A cada 6 horas
0 */6 * * *

# Apenas dias úteis às 23:00
0 23 * * 1-5

# Semanal (domingo às 03:00)
0 3 * * 0
```

## 🔧 Manutenção

### **Limpeza Automática**
- Backups antigos são removidos automaticamente
- Configurável via `BACKUP_RETENTION_DAYS`
- Mantém sempre os últimos 7 dias independente da configuração

### **Monitoramento de Espaço**
- Verificação automática de espaço em disco
- Alertas quando espaço < 10% disponível
- Limpeza emergencial se necessário

### **Verificação de Integridade**
- Validação automática após cada backup
- Verificação de checksums MD5
- Teste de abertura de arquivos ZIP

## 🚨 Solução de Problemas

### **Serviço Não Iniciando**
```bash
# Verificar logs
tail -f backend/logs/backup.log

# Reiniciar serviço
curl -X POST -H "Authorization: Bearer TOKEN" \
     http://localhost:5002/api/backup/start
```

### **Backup Falhando**
1. Verificar espaço em disco
2. Verificar permissões de escrita
3. Verificar conexão com banco de dados
4. Consultar logs detalhados

### **Recuperação de Emergência**
```bash
# Restaurar banco de dados
psql -h localhost -U postgres -d ssesmt < backup-folder/database.sql

# Restaurar arquivos
cp -r backup-folder/uploads/* backend/uploads/
```

## 📊 Métricas e Alertas

### **Indicadores de Saúde**
- **Verde (80-100)**: Sistema funcionando perfeitamente
- **Amarelo (60-79)**: Atenção necessária
- **Vermelho (0-59)**: Problemas críticos

### **Tipos de Alertas**
- ⚠️ **Backup Atrasado**: Último backup > 25 horas
- 🔴 **Falha de Backup**: Erro na criação de backup
- 💾 **Espaço Baixo**: Disco com < 10% livre
- 🔧 **Serviço Parado**: Backup automático inativo

## 🔐 Segurança

### **Controle de Acesso**
- Apenas usuários **master** podem acessar
- Autenticação via JWT obrigatória
- Logs de todas as operações

### **Proteção de Dados**
- Backups armazenados localmente
- Verificação de integridade automática
- Metadados criptografados (futuro)

## 📞 Suporte

Para problemas ou dúvidas:
1. Consulte os logs do sistema
2. Verifique o dashboard de saúde
3. Execute verificação de integridade
4. Contate o suporte técnico com logs detalhados

---

**⚡ Sistema de Backup SSESMT - Proteção Total de Dados Críticos**
