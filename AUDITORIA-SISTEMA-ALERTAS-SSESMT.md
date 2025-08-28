# 🔍 AUDITORIA COMPLETA - SISTEMA DE ALERTAS SSESMT

## 📋 RESUMO EXECUTIVO

Esta auditoria analisou detalhadamente todo o sistema de alertas implementado no SSESMT, identificando **3 tipos principais de alertas**, **2 sistemas de processamento distintos**, e **múltiplas integrações** com outras funcionalidades do sistema.

## 🚨 TIPOS DE ALERTAS EXISTENTES

### 1. **ALERTAS DE EPI (Equipment Alerts)**
- **Modelo**: `Alert` (alert.model.js)
- **Tipos**: 
  - `replacement` - Alertas de substituição de EPI
  - `return` - Alertas de devolução de EPI
- **Estrutura**:
  ```javascript
  {
    id: UUID,
    type: ENUM('replacement', 'return'),
    dueDate: DATE,
    message: TEXT,
    status: ENUM('pending', 'resolved'),
    timestamps: true
  }
  ```

### 2. **ALERTAS DE TREINAMENTO (Training Alerts)**
- **Modelo**: `TrainingAlert` (trainingAlert.model.js)
- **Tipos**:
  - `renewal` - Alertas de renovação de treinamento
  - `expired` - Alertas de treinamento vencido
- **Estrutura**:
  ```javascript
  {
    id: UUID,
    EmployeeId: UUID (FK),
    TrainingDeliveryId: UUID (FK),
    type: ENUM('renewal', 'expired'),
    dueDate: DATE,
    message: TEXT,
    status: ENUM('pending', 'resolved'),
    priority: ENUM('low', 'medium', 'high', 'critical'),
    daysUntilDue: INTEGER,
    resolvedAt: DATE,
    resolvedBy: UUID (FK)
  }
  ```

### 3. **ALERTAS DE PGR (Atualmente NÃO Implementados)**
- **Status**: ❌ **NÃO EXISTE** sistema de alertas para PGRs vencidos
- **Lacuna Identificada**: Não há monitoramento automático de vencimento de PGRs

## ⚙️ CRITÉRIOS DE DISPARO E FREQUÊNCIA

### 🔄 **Sistema Automatizado - Job de Notificações**
- **Arquivo**: `backend/src/jobs/notificationJob.js`
- **Frequência**: A cada **4 horas**
- **Horário**: Execução contínua via cron job
- **Inicialização**: Execução automática 10 segundos após inicialização do servidor

### 📊 **Critérios de Disparo para Treinamentos**
- **Arquivo**: `backend/src/services/trainingAlertService.js`
- **Lógica de Renovação**:
  ```javascript
  // Alertas de renovação: 30 dias antes do vencimento
  const renewalThreshold = 30; // dias
  
  // Alertas de vencimento: treinamentos já vencidos
  const expiredThreshold = 0; // dias
  ```

### 🛡️ **Critérios de Disparo para EPIs**
- **Arquivo**: `backend/src/controllers/epi.controller.js`
- **Lógica**: Alertas criados durante operações de entrega/devolução
- **Tipos**:
  - **Replacement**: Quando EPI precisa ser substituído
  - **Return**: Quando EPI precisa ser devolvido

## 🔄 FLUXO DE PROCESSAMENTO DE ALERTAS

### 1. **GERAÇÃO DE ALERTAS**
```mermaid
graph TD
    A[Job Executado a cada 4h] --> B[TrainingAlertService.processAlerts]
    B --> C[Buscar Treinamentos Próximos ao Vencimento]
    C --> D[Verificar se Alerta já Existe]
    D --> E[Criar Novo Alerta se Necessário]
    E --> F[Enviar Notificação via Email]
    F --> G[Atualizar Dashboard/Sidebar]
```

### 2. **ARMAZENAMENTO**
- **Banco de Dados**: PostgreSQL
- **Tabelas**:
  - `Alerts` - Alertas de EPI
  - `TrainingAlerts` - Alertas de treinamento
- **Índices**: Otimizados para consultas por status, data e funcionário

### 3. **ENVIO DE NOTIFICAÇÕES**
- **Serviço**: `backend/src/services/notificationService.js`
- **Método**: Email via SMTP
- **Templates**: Personalizados por tipo de alerta

### 4. **ESTADOS DOS ALERTAS**
- **pending**: Alerta ativo, aguardando resolução
- **resolved**: Alerta resolvido/tratado

## 🔗 INTEGRAÇÕES E DEPENDÊNCIAS

### 1. **FRONTEND - Dashboard**
- **Arquivo**: `frontend/src/pages/Dashboard.jsx`
- **Componente**: `AlertsTable` - Exibe alertas críticos
- **Dados**: Carregados via `dashboardService.getDashboardData()`

### 2. **FRONTEND - Sidebar**
- **Arquivo**: `frontend/src/components/layout/Sidebar.jsx`
- **Funcionalidade**: Badge piscante para alertas pendentes
- **Lógica**: Filtra alertas com vencimento ≤ 7 dias

### 3. **FRONTEND - Página de Alertas**
- **Arquivo**: `frontend/src/pages/Alerts.jsx`
- **Funcionalidade**: Visualização completa de todos os alertas
- **Serviço**: `frontend/src/services/alert.service.js`

### 4. **BACKEND - APIs**
- **Rotas**:
  - `GET /api/alerts` - Listar todos os alertas
  - `GET /api/alerts/pending` - Alertas pendentes
  - `PUT /api/alerts/:id/status` - Atualizar status
  - `DELETE /api/alerts/:id` - Remover alerta

## ⚠️ INCONSISTÊNCIAS E PROBLEMAS IDENTIFICADOS

### 1. **🚨 LACUNA CRÍTICA: Alertas de PGR**
- **Problema**: Não existe sistema de alertas para PGRs vencidos
- **Impacto**: PGRs podem vencer sem notificação automática
- **Recomendação**: Implementar sistema similar ao de treinamentos

### 2. **🔄 DUPLICAÇÃO DE MODELOS**
- **Problema**: Dois modelos separados (`Alert` e `TrainingAlert`)
- **Impacto**: Complexidade desnecessária na manutenção
- **Recomendação**: Considerar unificação em modelo único

### 3. **📊 INCONSISTÊNCIA DE PRIORIDADES**
- **Problema**: Modelo `Alert` não possui campo `priority`
- **Modelo `TrainingAlert`**: Possui prioridades (low, medium, high, critical)
- **Impacto**: Tratamento inconsistente entre tipos de alerta

### 4. **⏰ FREQUÊNCIA FIXA**
- **Problema**: Job executa a cada 4 horas independente da urgência
- **Impacto**: Alertas críticos podem demorar até 4h para serem detectados
- **Recomendação**: Implementar frequências dinâmicas baseadas na urgência

### 5. **🔍 FALTA DE AUDITORIA**
- **Problema**: Não há log de quando alertas foram criados/resolvidos
- **Impacto**: Dificuldade para rastrear histórico de alertas
- **Recomendação**: Implementar auditoria completa

## 📈 MÉTRICAS E MONITORAMENTO

### **Alertas Ativos no Sistema**
- **Treinamentos**: Monitorados automaticamente
- **EPIs**: Criados sob demanda
- **PGRs**: ❌ **NÃO MONITORADOS**

### **Performance do Job**
- **Última Execução**: Registrada em memória
- **Próxima Execução**: Calculada automaticamente
- **Status**: Disponível via método `getStatus()`

## 🎯 RECOMENDAÇÕES PARA ALERTAS DE PGR

### 1. **Estrutura Sugerida**
```javascript
{
  id: UUID,
  PGRId: UUID (FK),
  UnitId: UUID (FK),
  type: ENUM('renewal', 'expired'),
  dueDate: DATE,
  message: TEXT,
  status: ENUM('pending', 'resolved'),
  priority: ENUM('low', 'medium', 'high', 'critical'),
  daysUntilDue: INTEGER
}
```

### 2. **Critérios de Disparo**
- **Renovação**: 60 dias antes do vencimento
- **Crítico**: 30 dias antes do vencimento
- **Vencido**: Após data de validade

### 3. **Integração com Job Existente**
- Adicionar `PGRAlertService` similar ao `TrainingAlertService`
- Integrar no job de notificações existente
- Manter mesma frequência (4 horas)

## 📊 CONCLUSÃO

O sistema de alertas do SSESMT está **parcialmente implementado** com boa estrutura para treinamentos e EPIs, mas possui uma **lacuna crítica** na ausência de alertas para PGRs. A arquitetura existente é sólida e pode ser facilmente estendida para incluir alertas de PGR seguindo os padrões já estabelecidos.

**Status Geral**: ✅ **FUNCIONAL** para treinamentos e EPIs | ❌ **AUSENTE** para PGRs

## 🔧 DETALHES TÉCNICOS ADICIONAIS

### **Configuração do Job de Notificações**
```javascript
// Configuração atual em notificationJob.js
const cronExpression = '0 */4 * * *'; // A cada 4 horas
const timezone = 'America/Sao_Paulo';

// Inicialização automática
setTimeout(() => {
  this.executeJob();
}, 10000); // 10 segundos após inicialização
```

### **Lógica de Detecção de Alertas de Treinamento**
```javascript
// TrainingAlertService - Critérios específicos
const renewalDays = 30; // Alertas de renovação
const expiredDays = 0;  // Alertas de vencimento

// Query para buscar treinamentos próximos ao vencimento
WHERE dataValidade BETWEEN NOW() AND NOW() + INTERVAL '30 days'
AND status = 'ativo'
```

### **Sistema de Prioridades (Apenas TrainingAlert)**
- **low**: Mais de 30 dias para vencer
- **medium**: 15-30 dias para vencer
- **high**: 7-15 dias para vencer
- **critical**: Menos de 7 dias ou vencido

### **Integração com Email**
```javascript
// NotificationService - Envio de emails
const emailConfig = {
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
};
```

### **Filtros na Sidebar**
```javascript
// Lógica de badge piscante na sidebar
const urgentAlerts = alerts.filter(alert => {
  const dueDate = new Date(alert.dueDate);
  const diffDays = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
  return diffDays <= 7; // Considera urgente se vence em 7 dias ou menos
});
```

## 📋 CHECKLIST DE IMPLEMENTAÇÃO PARA ALERTAS DE PGR

### ✅ **Estrutura Existente Aproveitável**
- [x] Job de notificações funcionando
- [x] Serviço de email configurado
- [x] Frontend preparado para novos tipos de alerta
- [x] Banco de dados com estrutura similar

### ❌ **Componentes a Implementar**
- [ ] Modelo `PGRAlert`
- [ ] Serviço `PGRAlertService`
- [ ] Migração para tabela `PGRAlerts`
- [ ] Integração no job existente
- [ ] Templates de email para PGR
- [ ] Atualização do frontend para exibir alertas de PGR

### 🎯 **Estimativa de Implementação**
- **Backend**: 4-6 horas
- **Frontend**: 2-3 horas
- **Testes**: 2-3 horas
- **Total**: 8-12 horas de desenvolvimento

## 🔍 ANÁLISE DE SEGURANÇA

### **Validações Existentes**
- ✅ Autenticação obrigatória para todas as rotas de alertas
- ✅ Filtro por empresa/unidade do usuário
- ✅ Validação de permissões no backend

### **Possíveis Vulnerabilidades**
- ⚠️ Não há rate limiting para criação de alertas
- ⚠️ Falta validação de duplicatas em alguns cenários
- ⚠️ Logs de auditoria limitados

## 📊 MÉTRICAS DE PERFORMANCE

### **Consultas Otimizadas**
- Índices em campos críticos (status, dueDate, EmployeeId)
- Queries com LIMIT para evitar sobrecarga
- Cache de resultados no frontend (dashboard)

### **Pontos de Melhoria**
- Implementar paginação em listas grandes
- Adicionar cache Redis para alertas frequentes
- Otimizar queries com JOINs complexos

**Status Final da Auditoria**: ✅ **COMPLETA** - Sistema mapeado integralmente
