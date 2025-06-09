# 📚 Sistema de Treinamentos - SSESMT

## 🎯 Visão Geral

O Sistema de Treinamentos do SSESMT é uma solução completa para gestão de treinamentos de segurança e saúde ocupacional, desenvolvido para garantir compliance com as Normas Regulamentadoras (NRs) e facilitar o controle de capacitações obrigatórias.

### ✨ Principais Funcionalidades

- 🎓 **Gestão Completa de Treinamentos**: Cadastro, edição e controle de tipos de treinamento
- 📝 **Registro de Realizações**: Controle detalhado de quem fez qual treinamento e quando
- 📄 **Certificados Digitais**: Upload, armazenamento e download seguro de certificados
- ✍️ **Assinaturas Digitais**: Confirmação eletrônica dos funcionários
- 🚨 **Alertas Automáticos**: Notificações de vencimentos e necessidade de reciclagem
- 📊 **Dashboard Integrado**: Visão gerencial completa com métricas e indicadores
- 🔍 **Auditoria Completa**: Rastreabilidade total de todas as ações
- 🏢 **Multi-unidade**: Suporte a empresas com múltiplas filiais

## 🚀 Como Usar

### 📖 Documentação Completa
- **[Manual Completo](docs/MANUAL_TREINAMENTOS.md)** - Guia detalhado com exemplos práticos
- **[Manual em PDF](docs/MANUAL_TREINAMENTOS.pdf)** - Versão para impressão e distribuição
- **[Guia Rápido](docs/GUIA_RAPIDO_TREINAMENTOS.md)** - Início rápido em 5 minutos

### 🎬 Primeiros Passos

1. **Acesse o Sistema**
   ```
   → Login no SSESMT
   → Clique em "Treinamentos" na sidebar
   ```

2. **Crie Seu Primeiro Treinamento**
   ```
   → Clique em "Novo Treinamento"
   → Preencha: Nome, Categoria, Validade
   → Configure requisitos (certificado/assinatura)
   → Salve
   ```

3. **Registre uma Realização**
   ```
   → Vá para "Realizações"
   → Clique em "Nova Realização"
   → Selecione funcionário e treinamento
   → Preencha dados do instrutor
   → Faça upload do certificado
   → Registre
   ```

## 🏗️ Arquitetura Técnica

### Backend (Node.js + Express)
```
📁 backend/src/
├── 📄 models/
│   ├── Training.js              # Modelo de treinamentos
│   ├── TrainingDelivery.js      # Modelo de realizações
│   └── TrainingAlert.js         # Modelo de alertas
├── 📄 controllers/
│   ├── training.controller.js   # CRUD de treinamentos
│   ├── trainingDelivery.controller.js # Gestão de realizações
│   └── trainingAlert.controller.js    # Gestão de alertas
├── 📄 services/
│   └── trainingAlertService.js  # Lógica de negócio para alertas
├── 📄 routes/
│   ├── training.routes.js       # Rotas de treinamentos
│   ├── trainingDelivery.routes.js # Rotas de realizações
│   └── trainingAlert.routes.js  # Rotas de alertas
└── 📄 middleware/
    ├── trainingValidation.js    # Validações específicas
    └── certificateUpload.js     # Upload de certificados
```

### Frontend (React + ShadCN UI)
```
📁 src/
├── 📄 pages/
│   ├── Trainings.jsx           # Página principal de treinamentos
│   └── TrainingDeliveries.jsx  # Página de realizações
├── 📄 components/trainings/
│   ├── TrainingDialog.jsx      # Modal para criar/editar treinamentos
│   └── TrainingDeliveryDialog.jsx # Modal para realizações
├── 📄 services/
│   └── training.service.js     # Serviços de API
└── 📄 components/dashboard/
    ├── OverviewCards.jsx       # Cards com estatísticas
    └── AlertsTable.jsx         # Tabela de alertas críticos
```

## 🔧 Funcionalidades Técnicas

### 🗄️ Modelos de Dados

#### Training (Treinamentos)
```javascript
{
  id: UUID,
  name: String,           // Nome do treinamento
  description: String,    // Descrição detalhada
  category: Enum,         // EPI, SEGURANCA, SAUDE, etc.
  defaultValidityMonths: Integer, // Validade padrão
  requiresCertificate: Boolean,   // Exige certificado
  requiresSignature: Boolean,     // Exige assinatura
  normativeReference: String,     // Ex: NR-35, ISO 45001
  isActive: Boolean,      // Ativo/Inativo
  CompanyId: UUID         // Empresa proprietária
}
```

#### TrainingDelivery (Realizações)
```javascript
{
  id: UUID,
  EmployeeId: UUID,       // Funcionário treinado
  TrainingId: UUID,       // Treinamento realizado
  trainingDate: Date,     // Data da realização
  instructorName: String, // Nome do instrutor
  instructorEntity: String, // Empresa do instrutor
  validityMonths: Integer, // Validade específica
  expirationDate: Date,   // Data de vencimento
  nextTrainingDate: Date, // Data para próximo treinamento
  certificateFile: String, // Nome do arquivo
  certificateOriginalName: String, // Nome original
  employeeSignature: Text, // Assinatura digital
  employeeConfirmation: Boolean, // Confirmação
  confirmationDate: Date, // Data da confirmação
  status: Enum,           // ativo, vencido, cancelado
  notes: Text,            // Observações
  registeredBy: UUID      // Usuário que registrou
}
```

#### TrainingAlert (Alertas)
```javascript
{
  id: UUID,
  EmployeeId: UUID,       // Funcionário
  TrainingDeliveryId: UUID, // Realização relacionada
  type: Enum,             // renewal, expired
  dueDate: Date,          // Data de vencimento
  message: Text,          // Mensagem do alerta
  priority: Enum,         // low, medium, high, critical
  daysUntilDue: Integer,  // Dias até vencer
  status: Enum,           // pending, resolved
  resolvedAt: Date,       // Data de resolução
  resolvedBy: UUID        // Usuário que resolveu
}
```

### 🔒 Segurança e Validações

#### Validações de Input
- **Campos obrigatórios**: Nome, categoria, funcionário, treinamento, data
- **Formatos de data**: ISO 8601, não futuras, não muito antigas
- **Tamanhos de arquivo**: Máximo 10MB para certificados
- **Tipos de arquivo**: PDF, JPEG, PNG, WebP, DOC, DOCX
- **Sanitização**: Todos os inputs são sanitizados contra XSS

#### Controle de Acesso
- **Autenticação obrigatória**: Todas as rotas protegidas
- **Isolamento por empresa**: Dados 100% separados
- **Permissões por tipo**: Common, Admin, Master
- **Rate limiting**: Proteção contra ataques

### 📊 Sistema de Alertas

#### Geração Automática
```javascript
// Job diário às 6h (horário de Brasília)
- Busca treinamentos próximos do vencimento (30 dias)
- Calcula prioridade baseada em dias restantes
- Cria/atualiza alertas automaticamente
- Resolve alertas de treinamentos renovados
```

#### Priorização
- **Critical**: Vencido (≤ 0 dias)
- **High**: Vence em 1-7 dias  
- **Medium**: Vence em 8-15 dias
- **Low**: Vence em 16-30 dias

## 📈 Métricas e KPIs

### Dashboard Principal
- **Total de Treinamentos**: Cadastrados na empresa
- **Realizações Recentes**: Hoje/semana/mês
- **Taxa de Compliance**: % de funcionários com treinamentos válidos
- **Alertas Críticos**: Combinados (EPIs + Treinamentos)
- **Breakdown por Tipo**: Separação entre alertas de EPI e Treinamento

### Indicadores de Performance
- **Treinamentos Vencidos**: Meta = 0
- **Alertas Críticos**: Meta = 0  
- **Taxa de Compliance**: Meta > 95%
- **Tempo Médio de Resolução**: Alertas resolvidos rapidamente

## 🔄 Fluxos de Trabalho

### Fluxo de Implementação
```mermaid
graph TD
    A[Cadastrar Treinamentos] --> B[Definir Validades]
    B --> C[Configurar Requisitos]
    C --> D[Registrar Realizações Existentes]
    D --> E[Configurar Monitoramento]
    E --> F[Treinar Usuários]
```

### Fluxo de Funcionário Novo
```mermaid
graph TD
    A[Funcionário Contratado] --> B[Verificar Treinamentos Obrigatórios]
    B --> C[Agendar Treinamentos]
    C --> D[Realizar Treinamentos]
    D --> E[Registrar no Sistema]
    E --> F[Liberar para Atividades]
```

### Fluxo de Reciclagem
```mermaid
graph TD
    A[Sistema Gera Alerta] --> B[Verificar no Dashboard]
    B --> C[Agendar Reciclagem]
    C --> D[Realizar Treinamento]
    D --> E[Registrar Nova Realização]
    E --> F[Alerta Resolvido Automaticamente]
```

## 🎯 Casos de Uso Reais

### 1. Empresa de Construção Civil
- **NR-35** (Altura): Validade 24 meses
- **NR-18** (Construção): Validade 12 meses  
- **NR-6** (EPIs): Validade 12 meses
- **Integração**: Treinamento antes da entrega de EPIs

### 2. Indústria Química
- **NR-20** (Líquidos Inflamáveis): Validade 36 meses
- **NR-13** (Caldeiras): Validade 12 meses
- **CIPA**: Validade 12 meses
- **Certificações**: Upload obrigatório de certificados

### 3. Prestadora de Serviços
- **Treinamentos Básicos**: Validade 12 meses
- **Específicos por Cliente**: Validades variadas
- **Controle por Unidade**: Filiais separadas
- **Relatórios**: Para apresentar aos clientes

## 🚀 Roadmap Futuro

### Próximas Funcionalidades
- [ ] **Notificações por Email**: Alertas automáticos por email
- [ ] **Importação em Lote**: Upload de planilhas com realizações
- [ ] **Relatórios Avançados**: Exportação em Excel/PDF
- [ ] **Dashboard Específico**: Página dedicada aos treinamentos
- [ ] **Integração com Calendário**: Agendamento de treinamentos
- [ ] **QR Codes**: Para acesso rápido a certificados
- [ ] **App Mobile**: Versão para dispositivos móveis

### Melhorias Planejadas
- [ ] **Performance**: Otimização de consultas
- [ ] **UX**: Melhorias na interface
- [ ] **Automação**: Mais processos automatizados
- [ ] **Integrações**: APIs para sistemas externos

## 📞 Suporte e Contato

### Documentação
- 📖 **Manual Completo**: [docs/MANUAL_TREINAMENTOS.md](docs/MANUAL_TREINAMENTOS.md)
- 📄 **Manual PDF**: [docs/MANUAL_TREINAMENTOS.pdf](docs/MANUAL_TREINAMENTOS.pdf)
- ⚡ **Guia Rápido**: [docs/GUIA_RAPIDO_TREINAMENTOS.md](docs/GUIA_RAPIDO_TREINAMENTOS.md)

### Suporte Técnico
- 📧 **Email**: suporte@ssesmt.com.br
- 📱 **WhatsApp**: (11) 99999-9999
- ⏰ **Horário**: Segunda a Sexta, 8h às 18h
- 🆘 **Emergências**: 24h (casos críticos)

---

## 🏆 Conclusão

O Sistema de Treinamentos do SSESMT oferece uma solução completa e robusta para gestão de treinamentos de segurança e saúde ocupacional. Com funcionalidades avançadas, interface intuitiva e foco em compliance, é a ferramenta ideal para empresas que levam a sério a segurança de seus colaboradores.

**🎯 Resultado**: Compliance garantido, processos automatizados e colaboradores mais seguros!

---

*Sistema de Treinamentos SSESMT - Desenvolvido com ❤️ para a segurança no trabalho*
