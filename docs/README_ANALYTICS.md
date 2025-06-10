# Analytics - SSESMT

## 📋 Finalidade da Funcionalidade

O módulo de Analytics do SSESMT fornece insights avançados e visualizações de dados para apoiar a tomada de decisões estratégicas em segurança do trabalho. Através de dashboards interativos, relatórios automatizados e análises preditivas, permite identificar tendências, otimizar processos e garantir compliance com normas regulamentadoras.

## 🔧 Como Foi Implementada

### Arquitetura Técnica
- **Data Processing**: ETL automatizado para agregação de dados
- **Visualização**: Charts.js e Recharts para gráficos interativos
- **Cache Inteligente**: Redis para performance de consultas complexas
- **Exportação**: PDF e Excel para relatórios executivos
- **API Analytics**: Endpoints dedicados para métricas e KPIs

### Componentes Principais
```
backend/src/services/analyticsService.js - Processamento de dados
backend/src/controllers/analytics.controller.js - API de métricas
backend/src/jobs/analyticsJobs.js - Processamento em background
frontend/src/pages/Analytics/ - Dashboards e relatórios
frontend/src/components/Charts/ - Componentes de visualização
```

### Tipos de Análises
1. **Operacionais**: Entregas, devoluções, estoque
2. **Compliance**: Vencimentos, treinamentos, auditorias
3. **Financeiras**: Custos de EPIs, ROI de treinamentos
4. **Preditivas**: Tendências de vencimento, demanda futura
5. **Comportamentais**: Engajamento, confirmações digitais

## ⚙️ Configuração

### Variáveis de Ambiente (.env)
```bash
# Analytics Configuration
ANALYTICS_ENABLED=true
ANALYTICS_CACHE_TTL=3600 # 1 hora
ANALYTICS_BATCH_SIZE=1000
ANALYTICS_RETENTION_DAYS=365

# Data Processing
ETL_JOB_SCHEDULE=0 2 * * * # 2h da manhã
ANALYTICS_AGGREGATION_ENABLED=true
REAL_TIME_ANALYTICS=true

# Export Configuration
EXPORT_MAX_RECORDS=10000
PDF_GENERATION_TIMEOUT=30000
EXCEL_MEMORY_LIMIT=512MB

# Redis Cache
REDIS_ANALYTICS_PREFIX=analytics:
REDIS_CACHE_ENABLED=true
```

### Configuração de Métricas
```javascript
// Métricas principais configuráveis
const metrics = {
  epi: {
    deliveryRate: true,
    returnRate: true,
    costPerEmployee: true,
    wasteRate: true
  },
  training: {
    completionRate: true,
    averageScore: true,
    costPerHour: true,
    effectivenessIndex: true
  },
  compliance: {
    auditScore: true,
    violationRate: true,
    correctionTime: true,
    riskLevel: true
  }
};
```

### Configuração de Dashboards
```javascript
// Dashboards personalizáveis por perfil
const dashboardConfig = {
  executive: ['kpis', 'trends', 'costs', 'compliance'],
  manager: ['operations', 'team', 'alerts', 'reports'],
  supervisor: ['daily', 'employees', 'deliveries', 'issues'],
  auditor: ['compliance', 'violations', 'corrections', 'history']
};
```

## 🚀 Como Utilizar na Prática

### Acesso aos Analytics

1. **Navegação**
   - Menu principal → "Analytics"
   - Dashboards específicos por área
   - Relatórios pré-configurados

2. **Permissões**
   - Executivos: Acesso completo
   - Gestores: Dados da empresa/unidade
   - Supervisores: Dados da equipe
   - Auditores: Dados de compliance

### Fluxo de Uso - Dashboard Executivo

1. **Visão Geral (KPIs)**
   - Total de colaboradores ativos
   - Taxa de compliance geral
   - Custos mensais com EPIs
   - Índice de segurança

2. **Análise de Tendências**
   - Gráficos de evolução temporal
   - Comparação período anterior
   - Projeções futuras
   - Identificação de sazonalidades

3. **Análise Financeira**
   - Custo por colaborador
   - ROI de investimentos em segurança
   - Economia com prevenção
   - Orçamento vs. realizado

### Fluxo de Uso - Dashboard Operacional

1. **Monitoramento Diário**
   - Entregas do dia
   - Vencimentos próximos
   - Confirmações pendentes
   - Alertas críticos

2. **Gestão de Estoque**
   - Níveis atuais por EPI
   - Previsão de demanda
   - Pontos de reposição
   - Fornecedores críticos

3. **Performance da Equipe**
   - Produtividade por supervisor
   - Tempo médio de atendimento
   - Taxa de resolução de problemas
   - Satisfação dos colaboradores

### Fluxo de Uso - Relatórios

1. **Relatórios Automáticos**
   - Configurar periodicidade
   - Definir destinatários
   - Personalizar conteúdo
   - Agendar envios

2. **Relatórios Ad-hoc**
   - Selecionar período
   - Filtrar por critérios
   - Escolher visualizações
   - Exportar em múltiplos formatos

## 📊 Casos de Uso Cobertos

### Gestão Estratégica
- ✅ KPIs de segurança do trabalho
- ✅ Análise de custos e ROI
- ✅ Benchmarking entre unidades
- ✅ Planejamento orçamentário

### Gestão Operacional
- ✅ Monitoramento de entregas e devoluções
- ✅ Controle de estoque e demanda
- ✅ Performance de equipes
- ✅ Identificação de gargalos

### Compliance e Auditoria
- ✅ Relatórios regulamentares
- ✅ Histórico de conformidade
- ✅ Evidências para auditorias
- ✅ Rastreabilidade completa

### Análise Preditiva
- ✅ Previsão de vencimentos
- ✅ Demanda futura de EPIs
- ✅ Identificação de riscos
- ✅ Otimização de recursos

### Análise Comportamental
- ✅ Engajamento dos colaboradores
- ✅ Padrões de uso de EPIs
- ✅ Efetividade de treinamentos
- ✅ Satisfação e feedback

## 📈 Boas Práticas

### Para Executivos
1. **Foco em KPIs Estratégicos**
   - Definir métricas alinhadas aos objetivos
   - Revisar indicadores mensalmente
   - Comparar com benchmarks do setor

2. **Tomada de Decisão Data-Driven**
   - Basear decisões em dados concretos
   - Validar hipóteses com analytics
   - Monitorar impacto das ações

### Para Gestores
1. **Monitoramento Contínuo**
   - Verificar dashboards diariamente
   - Identificar tendências precocemente
   - Agir preventivamente em desvios

2. **Otimização de Processos**
   - Usar dados para melhorar eficiência
   - Identificar oportunidades de automação
   - Reduzir desperdícios e custos

### Para Analistas
1. **Qualidade dos Dados**
   - Validar consistência regularmente
   - Documentar metodologias
   - Manter histórico de mudanças

2. **Visualizações Efetivas**
   - Escolher gráficos apropriados
   - Usar cores e layouts consistentes
   - Incluir contexto e explicações

## ⚠️ Limitações Conhecidas

### Técnicas
- **Performance**: Consultas complexas podem ser lentas
- **Armazenamento**: Dados históricos consomem espaço
- **Processamento**: ETL pode impactar performance em horários de pico
- **Cache**: Dados podem estar defasados (até 1 hora)

### Funcionais
- **Granularidade**: Alguns dados só disponíveis em nível diário
- **Tempo Real**: Nem todas as métricas são atualizadas instantaneamente
- **Customização**: Dashboards têm limitações de personalização
- **Exportação**: Limitado a 10.000 registros por relatório

### Operacionais
- **Treinamento**: Usuários precisam entender interpretação de dados
- **Governança**: Necessário controle de acesso e qualidade
- **Manutenção**: Requer monitoramento e ajustes periódicos

## 🔍 Monitoramento e Troubleshooting

### Indicadores de Saúde
- Jobs de ETL executando sem erros (>99%)
- Tempo de resposta de consultas (<5s)
- Precisão dos dados (>99.5%)
- Disponibilidade do cache (>95%)

### Problemas Comuns

1. **Dashboards Lentos**
   ```bash
   # Verificar cache Redis
   redis-cli info memory
   
   # Otimizar queries
   EXPLAIN ANALYZE SELECT ...
   
   # Verificar índices
   npm run db:analyze-indexes
   ```

2. **Dados Inconsistentes**
   - Executar validação de dados
   - Verificar jobs de ETL
   - Revisar regras de negócio

3. **Exportações Falhando**
   - Verificar limites de memória
   - Reduzir período do relatório
   - Usar filtros mais específicos

### Comandos de Manutenção
```bash
# Reprocessar dados
npm run analytics:rebuild

# Limpar cache
npm run analytics:clear-cache

# Validar consistência
npm run analytics:validate

# Estatísticas de uso
npm run analytics:usage-stats
```

## 📊 Métricas Disponíveis

### EPIs
- Taxa de entrega/devolução
- Custo por colaborador
- Tempo médio de uso
- Taxa de desperdício
- Conformidade de uso

### Treinamentos
- Taxa de conclusão
- Nota média
- Custo por hora
- Efetividade
- Renovações necessárias

### Compliance
- Índice de conformidade
- Tempo de correção
- Violações por tipo
- Histórico de auditorias
- Riscos identificados

### Operacionais
- Produtividade da equipe
- Tempo de atendimento
- Volume de transações
- Disponibilidade do sistema
- Satisfação dos usuários

## 🔧 Customização e Extensão

### Adicionando Novas Métricas
```javascript
// backend/src/services/analyticsService.js
const customMetric = {
  name: 'custom_kpi',
  query: 'SELECT ...',
  aggregation: 'sum',
  period: 'daily',
  cache: true
};
```

### Criando Dashboards Personalizados
```javascript
// frontend/src/pages/Analytics/CustomDashboard.jsx
const customDashboard = {
  layout: 'grid',
  widgets: ['kpi', 'chart', 'table'],
  filters: ['date', 'unit', 'employee'],
  export: ['pdf', 'excel']
};
```

## 📞 Suporte e Documentação

### Recursos Disponíveis
- Documentação da API: `/api/docs/analytics`
- Guia do usuário: `/docs/analytics-user-guide.pdf`
- Vídeos tutoriais: Portal de treinamento
- FAQ: Base de conhecimento

### Suporte Técnico
- Email: analytics@ssesmt.com.br
- Chat: Disponível no sistema
- Telefone: (11) 9999-9999
- Horário: Segunda a sexta, 8h às 18h

---

**Versão**: 1.0  
**Última atualização**: Junho 2025  
**Compatibilidade**: SSESMT v2.0+
