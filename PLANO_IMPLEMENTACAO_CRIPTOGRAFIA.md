# 🔐 PLANO DE IMPLEMENTAÇÃO DE CRIPTOGRAFIA - SISTEMA SSESMT

**Data:** 20 de junho de 2025  
**Objetivo:** Implementar criptografia de dados sensíveis com ZERO impacto no funcionamento da aplicação  
**Estratégia:** Implementação gradual em Shadow Mode com rollback seguro

---

## 📊 **ANÁLISE COMPLETA DOS DADOS SENSÍVEIS**

### 🚨 **DADOS QUE PRECISAM SER CRIPTOGRAFADOS (LGPD/GDPR)**

#### **1. Modelo Employee (Colaboradores) - CRÍTICO**
- ✅ `name` - Nome completo do colaborador
- ✅ `cpf` - CPF (documento pessoal)
- ✅ `phone` - Telefone pessoal
- ✅ `address` - Endereço residencial
- ✅ `email` - Email pessoal

#### **2. Modelo User (Usuários) - CRÍTICO**
- ✅ `name` - Nome completo do usuário
- ✅ `phone` - Telefone de contato
- ✅ `address` - Endereço do usuário

#### **3. Modelo Company (Empresas) - MÉDIO**
- ✅ `name` - Razão social da empresa
- ✅ `cnpj` - CNPJ (documento empresarial)
- ✅ `phone` - Telefone empresarial
- ✅ `address` - Endereço empresarial
- ✅ `email` - Email empresarial

#### **4. Modelo Unit (Unidades) - MÉDIO**
- ✅ `name` - Nome da unidade
- ✅ `cnpj` - CNPJ da unidade
- ✅ `phone` - Telefone da unidade
- ✅ `address` - Endereço da unidade
- ✅ `email` - Email da unidade

### ❌ **DADOS QUE NÃO PRECISAM SER CRIPTOGRAFADOS**

#### **Campos de Sistema/Controle:**
- ❌ `id`, `createdAt`, `updatedAt` - Metadados do sistema
- ❌ `status`, `type`, `accountType` - Estados e tipos
- ❌ `matricula`, `setor`, `funcao` - Códigos organizacionais
- ❌ `admissao` - Datas administrativas
- ❌ `email` (User) - Login do sistema (precisa ser buscável)

#### **Campos de Relacionamento:**
- ❌ `UnitId`, `CompanyId`, `functionId` - Chaves estrangeiras
- ❌ `registeredBy`, `createdBy` - Referências de auditoria

---

## 🔍 **ANÁLISE DE IMPACTOS E DEPENDÊNCIAS**

### **📋 FUNCIONALIDADES AFETADAS:**

#### **1. Busca e Filtros:**
- 🔍 **Busca por nome** (Employee, User, Company, Unit)
- 🔍 **Filtros por CPF** (Employee)
- 🔍 **Busca por CNPJ** (Company, Unit)
- 🔍 **Filtros por telefone/email**

#### **2. Relatórios e Exportações:**
- 📊 **Relatórios Excel** (exportService.js)
- 📄 **Fichas de EPI em PDF** (epiPdfService.js, simplePdfService.js)
- 📈 **Analytics e dashboards**
- 📋 **Listagens de colaboradores**

#### **3. APIs e Controllers:**
- 🔌 **employee.controller.js** - CRUD de colaboradores
- 🔌 **user.controller.js** - Perfis de usuários
- 🔌 **company.controller.js** - Dados empresariais
- 🔌 **unit.controller.js** - Gestão de unidades

#### **4. Integrações:**
- 📧 **Confirmações digitais** (confirmationService.js)
- 🔔 **Notificações por email**
- 📝 **Auditoria** (auditService.js)
- 🔒 **Backup automático**

---

## 🏗️ **FASES DE IMPLEMENTAÇÃO**

### **🏗️ FASE 1 - ANÁLISE E PLANEJAMENTO (1-2 dias)**

#### **1.1 Validação do Ambiente**
```bash
# Verificar configurações atuais
✅ Confirmar ENCRYPTION_ENABLED=false
✅ Validar chave ENCRYPTION_KEY existente
✅ Testar conectividade do banco PostgreSQL
✅ Backup completo do banco antes de iniciar
```

#### **1.2 Mapeamento Completo**
```bash
# Identificar todas as dependências
✅ Listar todos os controllers que usam dados sensíveis
✅ Mapear todas as queries de busca/filtro
✅ Identificar relatórios que exibem dados sensíveis
✅ Documentar APIs que retornam dados pessoais
```

#### **1.3 Definição de Estratégia**
```bash
# Estratégia Shadow Mode
✅ Campos criptografados em paralelo aos originais
✅ Migração gradual sem interrupção
✅ Rollback seguro em caso de problemas
✅ Testes rigorosos em cada etapa
```

### **🏗️ FASE 2 - CRIAÇÃO DO SERVIÇO DE CRIPTOGRAFIA (2-3 dias)**

#### **2.1 Desenvolvimento do EncryptionService**
```javascript
// backend/src/services/encryptionService.js
class EncryptionService {
  constructor() {
    this.algorithm = 'aes-256-gcm';
    this.keyLength = 32;
    this.ivLength = 16;
    this.key = this.deriveKey(process.env.ENCRYPTION_KEY);
  }

  encrypt(plaintext) {
    // Implementação AES-256-GCM
    // Retorna: { encrypted, iv, tag }
  }

  decrypt(encryptedData) {
    // Descriptografia segura
    // Retorna: plaintext
  }

  // Métodos específicos para campos de modelo
  encryptField(value) { }
  decryptField(encryptedValue) { }
}
```

#### **2.2 Validação e Testes Unitários**
```bash
✅ Testes de encrypt/decrypt
✅ Validação de performance
✅ Testes de integridade de dados
✅ Verificação de compatibilidade
```

#### **2.3 Configuração de Chaves**
```bash
# Gestão segura de chaves
✅ Rotação de chaves implementada
✅ Backup das chaves de criptografia
✅ Versionamento de chaves
✅ Auditoria de uso das chaves
```

### **🏗️ FASE 3 - IMPLEMENTAÇÃO EM SHADOW MODE (3-4 dias)**

#### **3.1 Criação de Campos Criptografados**
```sql
-- Migração para adicionar campos _encrypted
ALTER TABLE "Employees" ADD COLUMN "name_encrypted" TEXT;
ALTER TABLE "Employees" ADD COLUMN "cpf_encrypted" TEXT;
ALTER TABLE "Employees" ADD COLUMN "phone_encrypted" TEXT;
ALTER TABLE "Employees" ADD COLUMN "address_encrypted" TEXT;
ALTER TABLE "Employees" ADD COLUMN "email_encrypted" TEXT;
-- Repetir para User, Company, Unit
```

#### **3.2 Implementação de Hooks Duplos**
```javascript
// Salvar dados em paralelo (original + criptografado)
Employee.addHook('beforeCreate', async (employee) => {
  if (employee.name) {
    employee.name_encrypted = encryptionService.encrypt(employee.name);
  }
  // Manter campo original funcionando
});
```

#### **3.3 Validação de Integridade**
```bash
✅ Verificar se dados são salvos corretamente
✅ Confirmar que descriptografia funciona
✅ Validar que sistema continua funcionando
✅ Testes de performance com criptografia

### **🏗️ FASE 4 - TESTES E VALIDAÇÃO (2-3 dias)**

#### **4.1 Testes de Funcionalidade**
```bash
# Validação completa do sistema
✅ Cadastro de colaboradores (encrypt automático)
✅ Edição de dados pessoais (re-encrypt)
✅ Listagem e busca (decrypt automático)
✅ Geração de relatórios Excel
✅ Geração de fichas EPI em PDF
✅ Confirmações digitais por email
✅ Backup e restore de dados
```

#### **4.2 Testes de Performance**
```bash
# Benchmarks críticos
✅ Tempo de listagem de colaboradores
✅ Performance de busca por nome/CPF
✅ Geração de relatórios grandes
✅ Tempo de backup com dados criptografados
✅ Uso de CPU/memória durante encrypt/decrypt
```

#### **4.3 Testes de Segurança**
```bash
# Validação de segurança
✅ Dados não legíveis no banco
✅ Logs não expõem dados sensíveis
✅ Auditoria funciona com dados criptografados
✅ Backup não contém dados em texto plano
```

### **🏗️ FASE 5 - MIGRAÇÃO CONTROLADA (2-3 dias)**

#### **5.1 Script de Migração de Dados**
```javascript
// Migrar dados existentes para campos criptografados
async function migrateExistingData() {
  const batchSize = 100;
  let offset = 0;

  while (true) {
    const employees = await Employee.findAll({
      limit: batchSize,
      offset: offset,
      raw: true
    });

    if (employees.length === 0) break;

    for (const employee of employees) {
      await Employee.update({
        name_encrypted: encryptionService.encrypt(employee.name),
        cpf_encrypted: encryptionService.encrypt(employee.cpf),
        // ... outros campos
      }, {
        where: { id: employee.id }
      });
    }

    offset += batchSize;
    console.log(`Migrados ${offset} colaboradores...`);
  }
}
```

#### **5.2 Validação da Migração**
```bash
✅ Verificar integridade dos dados migrados
✅ Confirmar que decrypt retorna dados originais
✅ Validar que não há dados perdidos
✅ Backup dos dados antes da migração
```

#### **5.3 Checkpoint de Segurança**
```bash
# Ponto de não retorno
✅ Backup completo antes da ativação
✅ Script de rollback testado
✅ Monitoramento ativo
✅ Equipe de suporte preparada
```

### **🏗️ FASE 6 - ATIVAÇÃO DEFINITIVA (1-2 dias)**

#### **6.1 Modificação dos Modelos**
```javascript
// Substituir getters/setters para usar campos criptografados
Employee.addHook('afterFind', (instances) => {
  if (Array.isArray(instances)) {
    instances.forEach(instance => {
      if (instance.name_encrypted) {
        instance.name = encryptionService.decrypt(instance.name_encrypted);
      }
    });
  } else if (instances && instances.name_encrypted) {
    instances.name = encryptionService.decrypt(instances.name_encrypted);
  }
});
```

#### **6.2 Atualização de Queries**
```bash
# Modificar buscas para usar campos descriptografados
✅ Busca por nome (descriptografar para comparar)
✅ Filtros por CPF (descriptografar para filtrar)
✅ Ordenação por nome (descriptografar para ordenar)
✅ Relatórios (descriptografar para exibir)
```

#### **6.3 Ativação da Criptografia**
```env
# Ativar criptografia no .env
ENCRYPTION_ENABLED=true
DEBUG_BYPASS_ENCRYPTION=false
DEVELOPMENT_MODE=false
```

### **🏗️ FASE 7 - MONITORAMENTO E VALIDAÇÃO (Contínuo)**

#### **7.1 Monitoramento Ativo**
```bash
# Alertas e logs
✅ Monitorar erros de encrypt/decrypt
✅ Alertas de performance degradada
✅ Logs de auditoria de criptografia
✅ Métricas de uso de CPU/memória
```

#### **7.2 Validação Pós-Ativação**
```bash
# Testes em produção
✅ Funcionalidades críticas funcionando
✅ Performance dentro do esperado
✅ Dados sendo criptografados corretamente
✅ Backups funcionando com dados criptografados
```

#### **7.3 Limpeza Final**
```sql
-- Após 30 dias de validação, remover campos antigos
ALTER TABLE "Employees" DROP COLUMN "name";
ALTER TABLE "Employees" DROP COLUMN "cpf";
-- Renomear campos criptografados
ALTER TABLE "Employees" RENAME COLUMN "name_encrypted" TO "name";
```

---

## ⚠️ **PONTOS CRÍTICOS DE ATENÇÃO**

### **🚨 RISCOS IDENTIFICADOS:**

1. **Performance:** Encrypt/decrypt pode impactar performance
2. **Busca:** Busca por campos criptografados é complexa
3. **Backup:** Backups precisam manter criptografia
4. **Rollback:** Processo de volta precisa ser testado
5. **Chaves:** Perda de chaves = perda de dados

### **🛡️ MITIGAÇÕES:**

1. **Cache:** Implementar cache de dados descriptografados
2. **Índices:** Criar índices para buscas eficientes
3. **Batch:** Processar em lotes para não sobrecarregar
4. **Monitoring:** Alertas em tempo real
5. **Backup de Chaves:** Múltiplas cópias seguras

---

## 📋 **CHECKLIST DE VALIDAÇÃO**

### **✅ Antes de Cada Fase:**
- [ ] Backup completo do banco
- [ ] Testes em ambiente de desenvolvimento
- [ ] Validação de rollback
- [ ] Equipe de suporte preparada

### **✅ Critérios de Sucesso:**
- [ ] Zero perda de dados
- [ ] Performance mantida (< 20% degradação)
- [ ] Todas as funcionalidades operacionais
- [ ] Dados sensíveis não legíveis no banco
- [ ] Conformidade com LGPD/GDPR

### **✅ Critérios de Rollback:**
- [ ] Perda de dados detectada
- [ ] Performance degradada > 50%
- [ ] Funcionalidades críticas quebradas
- [ ] Erros de criptografia > 1%

---

## 🎯 **CRONOGRAMA ESTIMADO**

**Total: 12-18 dias úteis**

- **Fase 1:** 2 dias (Análise)
- **Fase 2:** 3 dias (Desenvolvimento)
- **Fase 3:** 4 dias (Shadow Mode)
- **Fase 4:** 3 dias (Testes)
- **Fase 5:** 3 dias (Migração)
- **Fase 6:** 2 dias (Ativação)
- **Fase 7:** Contínuo (Monitoramento)

**Recomendação:** Executar em ambiente de homologação primeiro, depois produção.
```
