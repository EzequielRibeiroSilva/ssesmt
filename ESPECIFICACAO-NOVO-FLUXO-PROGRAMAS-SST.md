# 🔄 ESPECIFICAÇÃO TÉCNICA - NOVO FLUXO PROGRAMAS SST
**Data:** 28/08/2025  
**Versão:** 1.0  
**Status:** Especificação Técnica Completa

---

## 📋 RESUMO EXECUTIVO

### **Objetivo**
Reestruturar o fluxo da página Programas SST para refletir corretamente a relação normativa entre PGR e PCMSO conforme NR-1 e NR-7, onde o PCMSO sempre herda a validade do PGR ao qual está vinculado.

### **Mudança Conceitual**
- **ANTES:** PGR e PCMSO como documentos paralelos e independentes
- **DEPOIS:** PCMSO como documento derivado e dependente do PGR

---

## 🎯 JUSTIFICATIVA NORMATIVA

### **Base Legal**
- **NR-1:** Estabelece que programas de SST devem ser integrados
- **NR-7:** Define que PCMSO deve estar alinhado com avaliação de riscos (PGR)
- **Prática Real:** PCMSO sempre deriva do PGR e herda sua validade

### **Problemas do Fluxo Atual**
1. ❌ **Risco de Desalinhamento:** PCMSO pode ser criado sem vinculação ao PGR
2. ❌ **Duplicação de Validade:** Usuário pode definir validades diferentes
3. ❌ **Complexidade Desnecessária:** Duas abas para documentos relacionados
4. ❌ **Não Conformidade:** Não reflete a prática normativa real

---

## 🏗️ ARQUITETURA DO NOVO FLUXO

### **1. Estrutura Visual Proposta**

```
┌─────────────────────────────────────────────────────────────┐
│                    📋 PROGRAMAS SST                         │
├─────────────────────────────────────────────────────────────┤
│  🎯 Gestão integrada de PGR e PCMSO                        │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                ➕ NOVO PGR                          │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  📊 TABELA DE PGRs                                  │   │
│  │  ┌─────┬──────────┬──────────┬────────┬─────────┐   │   │
│  │  │ ID  │ IDENT.   │ VALIDADE │ STATUS │ AÇÕES   │   │   │
│  │  ├─────┼──────────┼──────────┼────────┼─────────┤   │   │
│  │  │ 001 │ PGR-2025 │ 12/2025  │ Ativo  │ 👁️✏️📥🏥 │   │   │
│  │  │ 002 │ PGR-2024 │ 12/2024  │ Ativo  │ 👁️✏️📥➕ │   │   │
│  │  └─────┴──────────┴──────────┴────────┴─────────┘   │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### **2. Lógica de Ações por PGR**

#### **Ações Padrão (Sempre Disponíveis):**
- 👁️ **Visualizar PGR** - Abre modal com detalhes completos
- ✏️ **Editar PGR** - Abre modal de edição
- 📥 **Download PGR** - Baixa documento PDF

#### **Ações PCMSO (Condicionais):**
- ➕ **Cadastrar PCMSO** - Exibido quando PGR não possui PCMSO vinculado
- 👁️ **Visualizar PCMSO** - Exibido quando PGR já possui PCMSO vinculado

---

## 🔧 IMPLEMENTAÇÃO TÉCNICA

### **1. Modificações no Backend**

#### **A. Novo Modelo PCMSO**
```javascript
// backend/src/models/PCMSO.js
module.exports = (sequelize) => {
  const PCMSO = sequelize.define('PCMSO', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    pgrId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'PGRs',
        key: 'id'
      }
    },
    identificador: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    // Herda validade do PGR automaticamente
    validadeInicio: {
      type: DataTypes.DATE,
      allowNull: false
    },
    validadeFim: {
      type: DataTypes.DATE,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('ativo', 'vencido', 'cancelado'),
      defaultValue: 'ativo'
    },
    documentoPath: {
      type: DataTypes.STRING,
      allowNull: true
    }
  });
  
  return PCMSO;
};
```

#### **B. Associações no index.js**
```javascript
// Adicionar em backend/src/models/index.js
PGR.hasOne(PCMSO, { foreignKey: 'pgrId' });
PCMSO.belongsTo(PGR, { foreignKey: 'pgrId' });
```

#### **C. Nova Migration**
```javascript
// backend/src/migrations/YYYYMMDD-create-pcmso.js
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('PCMSOs', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
      pgrId: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'PGRs',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      // ... outros campos
    });
  }
};
```

### **2. Modificações no Frontend**

#### **A. Atualização da ProgramasSst.jsx**
```jsx
// Remover aba PCMSO e modificar tabela PGR
const renderPGRActions = (pgr) => {
  return (
    <div className="flex space-x-2">
      {/* Ações padrão */}
      <Button size="sm" onClick={() => handleViewPGR(pgr)}>
        <Eye className="h-4 w-4" />
      </Button>
      <Button size="sm" onClick={() => handleEditPGR(pgr)}>
        <Edit className="h-4 w-4" />
      </Button>
      <Button size="sm" onClick={() => handleDownloadPGR(pgr)}>
        <Download className="h-4 w-4" />
      </Button>
      
      {/* Ação PCMSO condicional */}
      {pgr.PCMSO ? (
        <Button 
          size="sm" 
          variant="outline"
          onClick={() => handleViewPCMSO(pgr.PCMSO)}
          title="Visualizar PCMSO"
        >
          <Stethoscope className="h-4 w-4" />
        </Button>
      ) : (
        <Button 
          size="sm" 
          variant="outline"
          onClick={() => handleCreatePCMSO(pgr)}
          title="Cadastrar PCMSO"
        >
          <Plus className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
};
```

#### **B. Novo Componente CreatePCMSOModal**
```jsx
// frontend/src/components/pcmso/CreatePCMSOModal.jsx
const CreatePCMSOModal = ({ open, onClose, pgr, onSuccess }) => {
  // Modal para cadastro de PCMSO vinculado ao PGR
  // Herda automaticamente validade do PGR
  // Campos específicos do PCMSO
};
```

### **3. Novas Rotas de API**

#### **A. Rotas PCMSO**
```javascript
// backend/src/routes/pcmso.routes.js
router.post('/', createPCMSO);           // Criar PCMSO vinculado ao PGR
router.get('/pgr/:pgrId', getPCMSOByPGR); // Buscar PCMSO por PGR
router.get('/:id', getPCMSOById);        // Buscar PCMSO por ID
router.put('/:id', updatePCMSO);         // Atualizar PCMSO
router.delete('/:id', deletePCMSO);      // Excluir PCMSO
```

#### **B. Modificação na API PGR**
```javascript
// Incluir PCMSO nas consultas de PGR
const getPGRsByUnit = async (req, res) => {
  const pgrs = await PGR.findAll({
    where: { unitId },
    include: [
      { model: PCMSO, as: 'PCMSO' }, // Incluir PCMSO vinculado
      // ... outras associações
    ]
  });
};
```

---

## 🎨 DESIGN E UX

### **1. Indicadores Visuais**
- ➕ **Ícone Plus Verde** - Cadastrar PCMSO (quando não existe)
- 👁️ **Ícone Olho Azul** - Visualizar PCMSO (quando existe)
- 🏥 **Ícone Stethoscope** - Identificação visual do PCMSO

### **2. Tooltips Informativos**
- "Cadastrar PCMSO para este PGR"
- "Visualizar PCMSO vinculado"
- "PCMSO herdará a validade do PGR (DD/MM/AAAA)"

### **3. Confirmações**
```
┌─────────────────────────────────────────┐
│  ⚠️  CONFIRMAÇÃO DE CADASTRO PCMSO      │
├─────────────────────────────────────────┤
│                                         │
│  Você está criando um PCMSO para:      │
│                                         │
│  📋 PGR: PGR-2025-001                   │
│  📅 Validade: 01/01/2025 - 31/12/2025  │
│  🏢 Unidade: Matriz                     │
│                                         │
│  O PCMSO herdará automaticamente a     │
│  validade do PGR selecionado.          │
│                                         │
│  [ Cancelar ]  [ Confirmar Cadastro ]  │
└─────────────────────────────────────────┘
```

---

## ✅ BENEFÍCIOS DO NOVO FLUXO

### **1. Conformidade Normativa**
- ✅ Alinhamento com NR-1 e NR-7
- ✅ PCMSO sempre vinculado ao PGR correto
- ✅ Validade automática e consistente

### **2. Experiência do Usuário**
- ✅ Fluxo mais intuitivo e lógico
- ✅ Redução de erros de vinculação
- ✅ Interface mais limpa e organizada

### **3. Integridade dos Dados**
- ✅ Relacionamento obrigatório PGR → PCMSO
- ✅ Consistência de validades
- ✅ Rastreabilidade completa

### **4. Manutenibilidade**
- ✅ Código mais organizado
- ✅ Lógica de negócio clara
- ✅ Facilita futuras expansões

---

## 🚀 CRONOGRAMA DE IMPLEMENTAÇÃO

### **Fase 1: Backend (2-3 dias)**
1. Criar modelo PCMSO
2. Implementar migration
3. Desenvolver rotas de API
4. Testes de integração

### **Fase 2: Frontend (3-4 dias)**
1. Modificar página ProgramasSst
2. Criar componentes PCMSO
3. Implementar nova lógica de ações
4. Testes de interface

### **Fase 3: Validação (1-2 dias)**
1. Testes end-to-end
2. Validação com usuários
3. Ajustes finais
4. Deploy em produção

---

## 📝 CONSIDERAÇÕES FINAIS

O novo fluxo representa uma evolução significativa na conformidade normativa e usabilidade do sistema SSESMT. A implementação seguirá as melhores práticas de desenvolvimento e manterá a compatibilidade com os dados existentes.

**🎯 Próximo Passo:** Iniciar implementação do modelo PCMSO no backend.
