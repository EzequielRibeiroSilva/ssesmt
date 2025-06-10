# Dashboard de Notificações - SSESMT

## 📋 Finalidade da Funcionalidade

O Dashboard de Notificações é um sistema centralizado de alertas e lembretes que monitora automaticamente vencimentos de EPIs, treinamentos pendentes, confirmações digitais em atraso e outros eventos críticos do sistema. Funciona como um centro de comando para gestores manterem compliance e não perderem prazos importantes.

## 🔧 Como Foi Implementada

### Arquitetura Técnica
- **Jobs Automatizados**: Sistema de cron jobs para verificações periódicas
- **Processamento em Background**: Node-cron para execução assíncrona
- **Notificações em Tempo Real**: WebSocket para atualizações instantâneas
- **Sistema de Prioridades**: Classificação automática por urgência
- **Persistência**: Armazenamento de histórico de notificações

### Componentes Principais
```
backend/src/services/notificationService.js - Lógica de notificações
backend/src/jobs/notificationJobs.js - Jobs automatizados
backend/src/controllers/notification.controller.js - API de notificações
frontend/src/components/NotificationCenter.jsx - Interface de notificações
frontend/src/hooks/useNotifications.js - Hook para gerenciamento
```

### Tipos de Notificações
1. **Alertas de EPI**: Vencimentos próximos (7, 3, 1 dia)
2. **Treinamentos**: Renovações necessárias
3. **Confirmações Digitais**: Pendências e expirações
4. **Sistema**: Backups, atualizações, erros críticos
5. **Compliance**: Auditorias e relatórios obrigatórios

## ⚙️ Configuração

### Variáveis de Ambiente (.env)
```bash
# Configuração de Jobs
NOTIFICATION_JOB_ENABLED=true
NOTIFICATION_CHECK_INTERVAL=*/15 * * * * # A cada 15 minutos
EMAIL_NOTIFICATIONS_ENABLED=true

# Configuração de Alertas
EPI_WARNING_DAYS=7,3,1
TRAINING_WARNING_DAYS=30,15,7
CONFIRMATION_TIMEOUT_HOURS=168 # 7 dias

# Redis (opcional para performance)
REDIS_URL=redis://localhost:6379
REDIS_NOTIFICATIONS_KEY=ssesmt:notifications
```

### Configuração de Jobs
```javascript
// backend/src/jobs/notificationJobs.js
const schedule = {
  epiAlerts: '0 6 * * *',        // 6h da manhã
  trainingAlerts: '0 8 * * *',   // 8h da manhã
  confirmationAlerts: '0 */4 * * *', // A cada 4 horas
  systemHealth: '0 */1 * * *'    // A cada hora
};
```

### Configuração de Prioridades
```javascript
const priorities = {
  CRITICAL: { color: 'red', days: 1 },
  HIGH: { color: 'orange', days: 3 },
  MEDIUM: { color: 'yellow', days: 7 },
  LOW: { color: 'blue', days: 30 }
};
```

## 🚀 Como Utilizar na Prática

### Acesso ao Dashboard

1. **Localização**
   - Ícone de sino no header da aplicação
   - Badge com número de notificações pendentes
   - Página dedicada: `/notifications`

2. **Visualização**
   - Lista ordenada por prioridade e data
   - Filtros por tipo e status
   - Busca por colaborador ou EPI

### Fluxo de Uso - Gestor

1. **Monitoramento Diário**
   - Acessar dashboard pela manhã
   - Revisar alertas críticos (vermelho)
   - Planejar ações para alertas de alta prioridade

2. **Gestão de EPIs Vencendo**
   - Identificar EPIs próximos ao vencimento
   - Clicar na notificação para ir direto ao colaborador
   - Registrar nova entrega ou devolução
   - Marcar notificação como resolvida

3. **Acompanhamento de Treinamentos**
   - Verificar treinamentos vencidos/vencendo
   - Agendar renovações necessárias
   - Confirmar participação dos colaboradores

4. **Confirmações Digitais Pendentes**
   - Identificar confirmações em atraso
   - Reenviar emails se necessário
   - Contatar colaboradores diretamente

### Fluxo de Uso - Colaborador

1. **Notificações Pessoais**
   - Receber emails automáticos
   - Acessar sistema para detalhes
   - Confirmar recebimentos pendentes

2. **Auto-atendimento**
   - Verificar próprios vencimentos
   - Solicitar renovações de EPI
   - Confirmar participação em treinamentos

## 📊 Casos de Uso Cobertos

### Gestão de EPIs
- ✅ Alertas de vencimento (7, 3, 1 dia antes)
- ✅ EPIs vencidos não devolvidos
- ✅ Entregas sem confirmação digital
- ✅ Estoque baixo de EPIs críticos

### Gestão de Treinamentos
- ✅ Treinamentos vencendo (30, 15, 7 dias)
- ✅ Colaboradores sem treinamento obrigatório
- ✅ Confirmações de participação pendentes
- ✅ Certificados próximos ao vencimento

### Confirmações Digitais
- ✅ Links não acessados (24, 72, 168 horas)
- ✅ Confirmações parciais (dados incompletos)
- ✅ Emails com falha na entrega
- ✅ Tokens expirados

### Sistema e Compliance
- ✅ Backups com falha
- ✅ Relatórios obrigatórios pendentes
- ✅ Auditorias programadas
- ✅ Atualizações de sistema disponíveis

## 📈 Boas Práticas

### Para Gestores
1. **Verificação Matinal**
   - Revisar notificações diariamente pela manhã
   - Priorizar alertas críticos e de alta prioridade
   - Delegar ações quando necessário

2. **Gestão Proativa**
   - Não esperar alertas críticos para agir
   - Planejar renovações com antecedência
   - Manter dados de colaboradores atualizados

3. **Monitoramento de Tendências**
   - Identificar padrões de vencimentos
   - Ajustar políticas de reposição
   - Treinar equipe sobre prazos

### Para Administradores
1. **Configuração Adequada**
   - Ajustar intervalos de verificação conforme necessidade
   - Configurar emails de notificação
   - Monitorar performance dos jobs

2. **Manutenção Regular**
   - Limpar notificações antigas (>90 dias)
   - Verificar logs de jobs
   - Atualizar configurações conforme mudanças regulamentares

### Otimização de Performance
1. **Usar Redis** para cache de notificações frequentes
2. **Configurar índices** adequados no banco de dados
3. **Limitar histórico** de notificações (6 meses)
4. **Otimizar queries** de verificação

## ⚠️ Limitações Conhecidas

### Técnicas
- **Dependência de Jobs**: Requer que jobs estejam executando
- **Performance**: Muitas verificações podem impactar performance
- **Sincronização**: Delay entre evento e notificação (até 15 min)
- **Armazenamento**: Histórico pode crescer rapidamente

### Operacionais
- **Sobrecarga de Alertas**: Muitas notificações podem ser ignoradas
- **Falsos Positivos**: Alertas para situações já resolvidas
- **Dependência de Email**: Notificações externas dependem de email
- **Timezone**: Considerar fusos horários em empresas multi-regionais

### Configuração
- **Complexidade Inicial**: Muitos parâmetros para configurar
- **Manutenção**: Requer ajustes periódicos dos thresholds
- **Customização**: Difícil personalizar para necessidades específicas

## 🔍 Monitoramento e Troubleshooting

### Indicadores de Saúde
- Jobs executando sem erros (>99%)
- Tempo de resposta das notificações (<5s)
- Taxa de resolução de alertas (>80%)
- Precisão das notificações (>95%)

### Problemas Comuns

1. **Jobs Não Executam**
   ```bash
   # Verificar logs
   tail -f backend/logs/jobs.log
   
   # Verificar configuração
   echo $NOTIFICATION_JOB_ENABLED
   ```

2. **Muitas Notificações Falsas**
   - Ajustar thresholds de alerta
   - Verificar dados inconsistentes
   - Revisar lógica de verificação

3. **Performance Lenta**
   - Implementar cache Redis
   - Otimizar queries do banco
   - Reduzir frequência de jobs

4. **Notificações Não Chegam**
   - Verificar configuração de email
   - Checar logs de envio
   - Validar endereços de email

### Comandos Úteis
```bash
# Forçar execução de job
npm run job:notifications

# Verificar status dos jobs
npm run job:status

# Limpar notificações antigas
npm run notifications:cleanup

# Estatísticas de notificações
npm run notifications:stats
```

## 📊 Métricas e Relatórios

### Métricas Disponíveis
- Número de notificações por tipo/dia
- Tempo médio de resolução
- Taxa de falsos positivos
- Colaboradores com mais alertas
- EPIs com vencimento frequente

### Relatórios Automáticos
- Resumo semanal de alertas
- Relatório mensal de compliance
- Dashboard executivo de indicadores
- Análise de tendências de vencimentos

## 📞 Suporte e Manutenção

### Manutenção Preventiva
1. **Semanal**: Verificar logs de jobs
2. **Mensal**: Limpar notificações antigas
3. **Trimestral**: Revisar configurações e thresholds
4. **Anual**: Atualizar regras de compliance

### Suporte Técnico
- Logs detalhados em `backend/logs/notifications.log`
- Métricas em tempo real no dashboard admin
- Documentação da API em `/api/docs`
- Contato: suporte@ssesmt.com.br

---

**Versão**: 1.0  
**Última atualização**: Junho 2025  
**Compatibilidade**: SSESMT v2.0+
