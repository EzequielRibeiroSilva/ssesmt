# 🔒 Sistema de Backup e Recuperação - SSESMT

## 📋 Visão Geral

O Sistema de Backup e Recuperação do SSESMT foi projetado para garantir que **NUNCA** se percam dados críticos do sistema. Implementa múltiplas camadas de proteção e estratégias de backup para máxima segurança.

## 🏗️ Arquitetura do Sistema

### Componentes Principais

1. **BackupService** - Criação de backups completos
2. **RecoveryService** - Recuperação e verificação de integridade
3. **AutoBackupService** - Automação e monitoramento
4. **API Routes** - Interface REST para gerenciamento
5. **CLI Tools** - Ferramentas de linha de comando
6. **Frontend Interface** - Interface web para administração

### Tipos de Backup

#### 1. **Backup Completo**
- **PostgreSQL Dump** - Backup binário do banco de dados
- **JSON Estruturado** - Dados em formato legível com relacionamentos
- **Arquivos** - Upload de assinaturas e documentos
- **Manifesto** - Metadados e informações de integridade

#### 2. **Backup Automático**
- Agendamento via cron (padrão: diário às 2h)
- Backup antes de operações críticas
- Limpeza automática de backups antigos
- Monitoramento de saúde contínuo

#### 3. **Backup Incremental**
- Apenas mudanças desde o último backup
- Otimizado para operações frequentes
- Menor uso de espaço em disco

## 🚀 Como Usar

### Linha de Comando

```bash
# Criar backup manual
npm run backup:create

# Listar backups disponíveis
npm run backup:list

# Verificar saúde do sistema
npm run backup:health

# Verificar integridade de um backup
npm run backup verify <backup-id>

# Recuperar sistema de um backup
npm run backup recover <backup-id>

# Gerenciar serviço automático
npm run backup:service:start
npm run backup:service:stop
npm run backup:service:status

# Ver logs recentes
npm run backup:logs
```

### API REST

```javascript
// Verificar saúde
GET /api/backup/health

// Listar backups
GET /api/backup/list

// Criar backup
POST /api/backup/create
{
  "reason": "manual"
}

// Verificar integridade
POST /api/backup/verify/:backupId

// Recuperar sistema
POST /api/backup/recover/:backupId
{
  "skipSafetyBackup": false,
  "skipDatabase": false,
  "skipFiles": false
}

// Controlar serviço
POST /api/backup/service/start
POST /api/backup/service/stop
POST /api/backup/service/schedule
{
  "cronExpression": "0 2 * * *"
}
```

### Interface Web

Acesse `/backup-management` (apenas usuários master) para:
- Visualizar saúde do sistema
- Criar backups manuais
- Listar e verificar backups
- Controlar serviço automático
- Visualizar logs

## 🔧 Configuração

### Variáveis de Ambiente

```bash
# Banco de dados
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ssesmt
DB_USER=postgres
DB_PASSWORD=postgres

# Backup automático
NODE_ENV=production  # Inicia serviço automático
REQUIRE_BACKUP_FOR_CRITICAL_OPS=true  # Bloqueia operações se backup falhar
```

### Agendamento Personalizado

```javascript
// Alterar agendamento (formato cron)
autoBackupService.setSchedule('0 */6 * * *'); // A cada 6 horas
autoBackupService.setSchedule('0 2 * * 0');   // Domingo às 2h
autoBackupService.setSchedule('0 1 1 * *');   // 1º dia do mês à 1h
```

## 🛡️ Segurança e Integridade

### Verificações de Integridade

1. **Checksum SHA256** - Verificação de dados
2. **Contagem de Registros** - Validação de completude
3. **Estrutura de Arquivos** - Verificação de existência
4. **Formato JSON** - Validação de estrutura

### Backup de Segurança

Antes de qualquer recuperação, o sistema:
1. Cria backup automático dos dados atuais
2. Verifica integridade do backup de origem
3. Executa recuperação em transação
4. Valida dados após recuperação

### Operações Críticas Protegidas

O sistema cria backup automático antes de:
- Deletar colaboradores
- Deletar empresas
- Deletar usuários
- Deletar equipamentos
- Operações de migração

## 📊 Monitoramento

### Métricas de Saúde

- **Status Geral**: healthy, warning, critical, error
- **Pontuação**: 0-100 baseada em critérios
- **Idade do Último Backup**: Alerta se > 24h
- **Integridade**: Verificação automática
- **Serviço Ativo**: Status do backup automático

### Alertas Automáticos

- Backup com mais de 24h
- Falha na criação de backup
- Corrupção detectada
- Serviço parado
- Espaço em disco baixo

## 🔄 Recuperação

### Recuperação Completa

```bash
# Recuperar sistema completo
npm run backup recover backup-2025-01-15T10-30-00

# Com opções específicas
node scripts/backup-manager.js recover backup-id --skip-files
```

### Recuperação Seletiva

```javascript
// Recuperar apenas tabelas específicas
await recoveryService.performSelectiveRecovery(backupId, [
  'employees',
  'equipment',
  'deliveries'
]);
```

### Processo de Recuperação

1. **Verificação de Integridade** - Valida backup
2. **Backup de Segurança** - Protege dados atuais
3. **Recuperação de Banco** - Restaura PostgreSQL
4. **Recuperação de Arquivos** - Restaura uploads
5. **Validação Final** - Confirma integridade

## 📁 Estrutura de Arquivos

```
backend/
├── backups/                          # Diretório de backups
│   ├── backup-YYYY-MM-DDTHH-mm-ss.sql       # Dump PostgreSQL
│   ├── backup-YYYY-MM-DDTHH-mm-ss.json      # Dados estruturados
│   ├── backup-YYYY-MM-DDTHH-mm-ss-files/    # Arquivos de upload
│   └── backup-YYYY-MM-DDTHH-mm-ss-manifest.json # Manifesto
├── logs/
│   └── backup.log                    # Logs do sistema
├── src/services/
│   ├── backup.service.js             # Criação de backups
│   ├── recovery.service.js           # Recuperação
│   └── autoBackup.service.js         # Automação
├── src/routes/
│   └── backup.routes.js              # API REST
├── src/middleware/
│   └── backup.middleware.js          # Middleware de proteção
└── scripts/
    └── backup-manager.js             # CLI
```

## 🚨 Troubleshooting

### Problemas Comuns

#### Erro: "pg_dump not found"
```bash
# Instalar PostgreSQL client
sudo apt-get install postgresql-client  # Ubuntu/Debian
brew install postgresql                 # macOS
```

#### Erro: "Permission denied"
```bash
# Verificar permissões do diretório
chmod 755 backend/backups
chown -R user:group backend/backups
```

#### Backup Corrompido
```bash
# Verificar integridade
npm run backup verify <backup-id>

# Criar novo backup
npm run backup:create
```

#### Serviço Não Inicia
```bash
# Verificar logs
npm run backup:logs

# Reiniciar serviço
npm run backup:service:stop
npm run backup:service:start
```

### Logs e Debugging

```bash
# Ver logs detalhados
tail -f backend/logs/backup.log

# Verificar saúde completa
npm run backup:health

# Testar conectividade do banco
node -e "require('./src/models').sequelize.authenticate().then(() => console.log('OK'))"
```

## 📈 Melhores Práticas

### Produção

1. **Backup Diário Automático** - Configure para horário de baixo uso
2. **Retenção de 30 Dias** - Mantenha histórico adequado
3. **Monitoramento Ativo** - Verifique saúde regularmente
4. **Teste de Recuperação** - Teste mensalmente em ambiente separado
5. **Backup Externo** - Copie backups para storage externo

### Desenvolvimento

1. **Backup Antes de Migrações** - Sempre proteja antes de mudanças
2. **Teste de Funcionalidades** - Use ambiente de teste
3. **Backup Manual** - Crie antes de operações arriscadas

### Segurança

1. **Acesso Restrito** - Apenas usuários master
2. **Criptografia** - Considere criptografar backups sensíveis
3. **Auditoria** - Monitore quem acessa backups
4. **Localização Segura** - Armazene em local protegido

## 🔮 Roadmap Futuro

- [ ] Backup incremental automático
- [ ] Compressão de backups
- [ ] Criptografia de backups
- [ ] Backup para cloud (AWS S3, Google Cloud)
- [ ] Interface de recuperação no frontend
- [ ] Notificações por email/Slack
- [ ] Métricas avançadas e dashboards
- [ ] Backup de configurações do sistema
- [ ] Versionamento de esquema de banco

---

## 📞 Suporte

Para problemas ou dúvidas sobre o sistema de backup:

1. Verifique os logs: `npm run backup:logs`
2. Execute diagnóstico: `npm run backup:health`
3. Consulte esta documentação
4. Entre em contato com a equipe de desenvolvimento

**⚠️ IMPORTANTE**: Em caso de perda de dados, NÃO execute operações que possam sobrescrever dados. Entre em contato imediatamente com o suporte técnico.
