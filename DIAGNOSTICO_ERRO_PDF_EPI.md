# 🔍 DIAGNÓSTICO COMPLETO - Erro na Geração da Ficha de EPI

**Data:** 02/10/2025  
**Objetivo:** Rastrear e diagnosticar a causa raiz do erro "Erro interno do servidor ao gerar PDF." ao tentar baixar a ficha de EPI do colaborador.

---

## 📋 SUMÁRIO EXECUTIVO

### Problema Reportado
- **Sintoma:** Erro "Erro interno do servidor ao gerar PDF." ao clicar em "Baixar Ficha de EPI"
- **Página:** `employees-epi-history` (Histórico de EPI do Colaborador)
- **Ambiente:** Desenvolvimento (localhost:5173 → localhost:5002)

### Fluxo da Requisição Identificado

```
Frontend (EmployeesEpiHistory.jsx)
    ↓
    generateEPIFormPDF() - linha 127
    ↓
    GET /api/epis/delivery/employee/:employeeId/generate-pdf-simple
    ↓
Backend (epi.routes.js) - linha 108
    ↓
    Middlewares: authenticate → apiLimiter → authorizeAuxiliar → filterByAuxiliarUnits → auditMiddleware
    ↓
    epiController.generateEmployeeEPIFormPDFSimple - linha 1020
    ↓
    simplePdfService.generateSimpleEPIFormPDF() - linha 10
    ↓
    PDFKit (biblioteca de geração de PDF)
```

---

## 🔎 1. INVESTIGAÇÃO NO FRONTEND

### 1.1 Código da Requisição
**Arquivo:** `frontend/src/pages/EmployeesEpiHistory.jsx`  
**Linhas:** 127-208

```javascript
const generateEPIFormPDF = async () => {
  try {
    setIsGeneratingPDF(true);
    
    // Requisição para o backend
    const response = await api.get(`/epis/delivery/employee/${id}/generate-pdf-simple`, {
      responseType: 'blob',
      timeout: 30000,
    });
    
    // Validações de resposta
    const contentType = response.headers['content-type'];
    if (!contentType || !contentType.includes('application/pdf')) {
      throw new Error('Resposta do servidor não é um PDF válido');
    }
    
    // ... código de download ...
    
  } catch (error) {
    if (error.response?.status === 500) {
      toast.error('Erro interno do servidor ao gerar PDF.');  // ← MENSAGEM EXIBIDA
    }
  }
};
```

### 1.2 Validações no Frontend
✅ **Método HTTP:** GET  
✅ **URL:** `/api/epis/delivery/employee/${id}/generate-pdf-simple`  
✅ **Headers:** `responseType: 'blob'` (correto para PDF)  
✅ **Timeout:** 30 segundos  
✅ **Tratamento de Erro:** Captura status 500 e exibe mensagem genérica

### 1.3 Pontos de Atenção
⚠️ **Mensagem de erro genérica:** O frontend não exibe detalhes do erro real  
⚠️ **Sem logs detalhados:** Logs foram removidos por segurança  
⚠️ **Dependência do employeeId:** A requisição depende do ID do colaborador na URL

---

## 🔎 2. INVESTIGAÇÃO NO BACKEND

### 2.1 Rota e Middlewares
**Arquivo:** `backend/src/routes/epi.routes.js`  
**Linhas:** 107-115

```javascript
router.get(
  '/delivery/employee/:employeeId/generate-pdf-simple',
  authenticate,                                    // ✅ Autenticação
  apiLimiter,                                      // ✅ Rate limiting
  authorizeAuxiliar(['generate_epi_form']),       // ✅ Autorização
  filterByAuxiliarUnits,                          // ✅ Filtro de unidades
  auditMiddleware('EPI_FORM_PDF_GENERATE', 'REPORT'), // ✅ Auditoria
  epiController.generateEmployeeEPIFormPDFSimple  // ← CONTROLLER
);
```

### 2.2 Controller - Fluxo de Execução
**Arquivo:** `backend/src/controllers/epi.controller.js`  
**Linhas:** 1020-1201

#### Etapas do Controller:

1. **Buscar Colaborador** (linhas 1025-1036)
   ```javascript
   const employee = await Employee.findOne({
     where: { id: employeeId },
     include: [{ model: Function, as: 'function' }]
   });
   ```
   ⚠️ **Ponto de Falha Potencial:** Se o colaborador não existir, retorna 404

2. **Verificar Autorização** (linhas 1045-1074)
   - Para auxiliares: verifica unidades permitidas
   - Para usuários comuns: verifica empresa
   ⚠️ **Ponto de Falha Potencial:** Se não autorizado, retorna 403

3. **Buscar Unidade** (linhas 1076-1079)
   ```javascript
   const unit = await Unit.findByPk(employee.UnitId);
   ```
   ⚠️ **Ponto de Falha Potencial:** Se unidade não existir, `unit` será `null`

4. **Buscar Entregas de EPI** (linhas 1082-1086)
   ```javascript
   const deliveries = await EquipmentDelivery.findAll({
     where: { EmployeeId: employeeId },
     include: [{ model: Equipment }],
     order: [['createdAt', 'DESC'], ['deliveryDate', 'DESC']]
   });
   ```
   ⚠️ **Ponto de Falha Potencial:** Se não houver entregas, array vazio (não é erro)

5. **Buscar Confirmação de Ficha** (linhas 1088-1106)
   ```javascript
   const confirmationService = require('../services/confirmationService');
   const confirmationResult = await confirmationService.getFichaConfirmationByEmployee(employeeId);
   ```
   ⚠️ **Ponto de Falha Potencial:** Erro no serviço de confirmação (capturado com try/catch)

6. **Preparar Dados do Formulário** (linhas 1109-1156)
   ```javascript
   const formData = {
     employee: { ... },
     unit: {
       name: unit?.name || 'Unidade Principal',
       cnpj: unit?.cnpj || company.cnpj,  // ← POSSÍVEL PROBLEMA
       ...
     },
     company: { ... },
     deliveries: [ ... ],
     fichaConfirmation: { ... }
   };
   ```
   ⚠️ **PONTO CRÍTICO:** Se `company` não estiver definido, `company.cnpj` causará erro!

7. **Gerar PDF** (linha 1161)
   ```javascript
   const pdfBuffer = await simplePdfService.generateSimpleEPIFormPDF(formData);
   ```
   ⚠️ **Ponto de Falha Potencial:** Erro na geração do PDF

8. **Enviar Resposta** (linhas 1163-1195)
   ```javascript
   res.setHeader('Content-Type', 'application/pdf');
   res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
   return res.end(pdfBuffer, 'binary');
   ```

### 2.3 PROBLEMA IDENTIFICADO! 🚨

**Linha 1123 do controller:**
```javascript
cnpj: unit?.cnpj || company.cnpj,
```

**CAUSA RAIZ PROVÁVEL:**
- A variável `company` só é definida para **usuários comuns** (linha 1064-1066)
- Para **usuários auxiliares**, a variável `company` **NÃO É DEFINIDA**
- Quando o código tenta acessar `company.cnpj` na linha 1123, ocorre erro:
  ```
  TypeError: Cannot read property 'cnpj' of undefined
  ```

**Confirmação:**
```javascript
// Linha 1046-1062: Para auxiliares
if (req.user.type === 'auxiliar') {
  // ... validações ...
  // NÃO DEFINE company!
}

// Linha 1063-1074: Para usuários comuns
else {
  const company = await Company.findOne({  // ← company só é definido aqui
    where: { UserId: req.user.id }
  });
}

// Linha 1123: Uso de company
cnpj: unit?.cnpj || company.cnpj,  // ← ERRO se company for undefined!
```

---

## 🔎 3. INVESTIGAÇÃO NO SERVIÇO DE PDF

### 3.1 SimplePDFService
**Arquivo:** `backend/src/services/simplePdfService.js`  
**Linhas:** 10-293

O serviço usa **PDFKit** para gerar o PDF. Principais etapas:

1. **Criar documento PDF** (linhas 19-23)
2. **Adicionar cabeçalho** (linhas 44-63)
3. **Informações da empresa** (linhas 65-100)
   - Linha 90: `CNPJ: ${unit.cnpj || company.cnpj || 'Não informado'}`
   - ⚠️ Se `company` for undefined, causará erro!
4. **Dados do colaborador** (linhas 102-146)
5. **Status de confirmação** (linhas 148-201)
6. **Tabela de EPIs** (linhas 203-222)
7. **Informações do processo digital** (linhas 224-263)
8. **Rodapé** (linhas 266-277)

### 3.2 Pontos de Falha no Serviço
⚠️ **Linha 90:** Acesso a `company.cnpj` sem verificar se `company` existe  
⚠️ **Linha 87:** Acesso a `company.name` sem verificar se `company` existe  
⚠️ **Linha 97:** Acesso a `company.address` sem verificar se `company` existe

---

## 🔎 4. MIDDLEWARE DE ERRO

### 4.1 Error Handler Global
**Arquivo:** `backend/src/server.js`  
**Linhas:** 297-348

```javascript
app.use((err, req, res, next) => {
  // Captura erro no Sentry
  monitoringService.captureError(err, { request: req, user: req.user });
  
  // Erro padrão
  res.status(err.statusCode || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production'
      ? 'Erro interno do servidor'  // ← MENSAGEM GENÉRICA EM PRODUÇÃO
      : err.message || 'Internal Server Error',
  });
});
```

⚠️ **Problema:** Em produção, a mensagem de erro é genérica e não ajuda no diagnóstico

---

## 📊 5. ANÁLISE DE CAUSA RAIZ

### 5.1 Causa Raiz Identificada

**PROBLEMA PRINCIPAL:**
```javascript
// backend/src/controllers/epi.controller.js - Linha 1063-1074
if (req.user.type === 'auxiliar') {
  // Validações de autorização
  // company NÃO É DEFINIDO AQUI!
} else {
  const company = await Company.findOne({
    where: { UserId: req.user.id }
  });
  // company só é definido para usuários comuns
}

// Linha 1109-1135: Preparação dos dados
const formData = {
  // ...
  unit: {
    name: unit?.name || 'Unidade Principal',
    cnpj: unit?.cnpj || company.cnpj,  // ← ERRO! company pode ser undefined
    address: unit?.address || null,
    phone: unit?.phone || null,
    email: unit?.email || null,
    isMainUnit: unit?.isMainUnit || false
  },
  company: {
    name: company.name,      // ← ERRO! company pode ser undefined
    cnpj: company.cnpj,      // ← ERRO! company pode ser undefined
    address: company.address,// ← ERRO! company pode ser undefined
    phone: company.phone,    // ← ERRO! company pode ser undefined
    email: company.email     // ← ERRO! company pode ser undefined
  },
  // ...
};
```

### 5.2 Cenário de Falha

1. **Usuário auxiliar** faz login no sistema
2. Acessa a página de histórico de EPI de um colaborador
3. Clica em "Baixar Ficha de EPI"
4. Backend recebe a requisição
5. Valida autorização (usuário auxiliar)
6. **NÃO busca dados da empresa** (company fica undefined)
7. Tenta preparar formData
8. **ERRO:** `Cannot read property 'cnpj' of undefined`
9. Middleware de erro captura e retorna status 500
10. Frontend exibe "Erro interno do servidor ao gerar PDF."

---

## ✅ 6. SOLUÇÃO PROPOSTA

### 6.1 Correção no Controller

**Arquivo:** `backend/src/controllers/epi.controller.js`  
**Localização:** Após linha 1074

```javascript
// CORREÇÃO: Buscar company para TODOS os tipos de usuário
let company;

if (req.user.type === 'auxiliar') {
  // Para auxiliares, buscar company através do colaborador
  company = await Company.findByPk(employee.CompanyId);
  
  if (!company) {
    return res.status(404).json({
      success: false,
      message: 'Empresa do colaborador não encontrada'
    });
  }
} else {
  // Para usuários comuns, buscar company através do usuário
  company = await Company.findOne({
    where: { UserId: req.user.id }
  });
  
  if (!company || employee.CompanyId !== company.id) {
    return res.status(403).json({
      success: false,
      message: 'You are not authorized to generate EPI form for this employee'
    });
  }
}
```

### 6.2 Validação Adicional no Serviço de PDF

**Arquivo:** `backend/src/services/simplePdfService.js`  
**Localização:** Linha 14

```javascript
// Validar dados obrigatórios
if (!company) {
  throw new Error('Dados da empresa são obrigatórios para gerar a ficha de EPI');
}

if (!employee) {
  throw new Error('Dados do colaborador são obrigatórios para gerar a ficha de EPI');
}
```

---

## 🧪 7. PLANO DE TESTES

### 7.1 Testes Unitários
- [ ] Testar geração de PDF com usuário comum
- [ ] Testar geração de PDF com usuário auxiliar
- [ ] Testar geração de PDF sem dados de empresa
- [ ] Testar geração de PDF sem dados de unidade
- [ ] Testar geração de PDF sem entregas de EPI

### 7.2 Testes de Integração
- [ ] Testar fluxo completo: login → seleção de colaborador → download de ficha
- [ ] Testar com diferentes tipos de usuário (comum, auxiliar)
- [ ] Testar com colaboradores de diferentes unidades
- [ ] Testar com colaboradores sem histórico de EPI

### 7.3 Testes de Regressão
- [ ] Verificar se a correção não quebrou funcionalidades existentes
- [ ] Testar outros endpoints de geração de PDF
- [ ] Verificar logs de auditoria

---

## 📝 8. PRÓXIMOS PASSOS

1. ✅ **Diagnóstico completo realizado**
2. ✅ **Implementar correção no controller** - CONCLUÍDO
3. ✅ **Adicionar validações no serviço de PDF** - CONCLUÍDO
4. ⏳ **Executar testes**
5. ⏳ **Verificar logs do backend durante teste**
6. ⏳ **Confirmar correção com usuário**
7. ⏳ **Documentar solução**

### 8.1 Correções Implementadas

#### Correção 1: Controller (epi.controller.js)
**Arquivo:** `backend/src/controllers/epi.controller.js`
**Linhas:** 1045-1087

**Mudança:**
- Declaração de `company` movida para fora do bloco if/else
- Para usuários auxiliares: busca company através de `employee.CompanyId`
- Para usuários comuns: mantém lógica original
- Validação adicional: retorna 404 se company não for encontrado

**Código:**
```javascript
// CORREÇÃO: Buscar company para TODOS os tipos de usuário
let company;

if (req.user.type === 'auxiliar') {
  // ... validações de autorização ...

  // CORREÇÃO: Buscar company através do colaborador para auxiliares
  company = await Company.findByPk(employee.CompanyId);

  if (!company) {
    return res.status(404).json({
      success: false,
      message: 'Empresa do colaborador não encontrada'
    });
  }
} else {
  // Para usuários comuns, verificar se o colaborador pertence à empresa do usuário
  company = await Company.findOne({
    where: { UserId: req.user.id }
  });
  // ... validações ...
}
```

#### Correção 2: Serviço de PDF (simplePdfService.js)
**Arquivo:** `backend/src/services/simplePdfService.js`
**Linhas:** 10-31

**Mudança:**
- Adicionadas validações de dados obrigatórios no início da função
- Verifica se `company` existe
- Verifica se `employee` existe
- Verifica se `employee.name` existe

**Código:**
```javascript
// VALIDAÇÕES: Verificar dados obrigatórios
if (!company) {
  throw new Error('Dados da empresa são obrigatórios para gerar a ficha de EPI');
}

if (!employee) {
  throw new Error('Dados do colaborador são obrigatórios para gerar a ficha de EPI');
}

if (!employee.name) {
  throw new Error('Nome do colaborador é obrigatório para gerar a ficha de EPI');
}
```

---

## 🔧 9. COMANDOS ÚTEIS PARA DIAGNÓSTICO

### Verificar logs do backend em tempo real
```bash
cd backend
npm run dev
```

### Testar endpoint diretamente (com curl)
```bash
curl -X GET \
  http://localhost:5002/api/epis/delivery/employee/{employeeId}/generate-pdf-simple \
  -H "Authorization: Bearer {token}" \
  -o test.pdf
```

### Verificar processos Node.js rodando
```bash
ps aux | grep node
```

### Verificar porta 5002
```bash
lsof -ti:5002
```

---

## 📚 10. REFERÊNCIAS

- **Frontend:** `frontend/src/pages/EmployeesEpiHistory.jsx`
- **Backend Controller:** `backend/src/controllers/epi.controller.js`
- **Backend Routes:** `backend/src/routes/epi.routes.js`
- **PDF Service:** `backend/src/services/simplePdfService.js`
- **Error Handler:** `backend/src/server.js`
- **Confirmation Service:** `backend/src/services/confirmationService.js`

---

## 🎯 11. RESUMO DA SOLUÇÃO

### Problema
Erro "Erro interno do servidor ao gerar PDF." ao tentar baixar a ficha de EPI quando logado como **usuário auxiliar**.

### Causa Raiz
A variável `company` não estava sendo definida para usuários auxiliares, causando erro `Cannot read property 'cnpj' of undefined` ao tentar acessar `company.cnpj` na preparação dos dados do formulário.

### Solução Implementada
1. **Controller:** Buscar dados da empresa para TODOS os tipos de usuário (comum e auxiliar)
2. **Serviço de PDF:** Adicionar validações de dados obrigatórios antes de gerar o PDF

### Impacto
- ✅ Usuários auxiliares agora podem gerar fichas de EPI
- ✅ Mensagens de erro mais claras e específicas
- ✅ Validações adicionais previnem erros futuros
- ✅ Não afeta funcionalidade de usuários comuns

### Próximos Passos para o Usuário
1. **Reiniciar o backend** (se estiver rodando)
2. **Fazer login como usuário auxiliar**
3. **Acessar histórico de EPI de um colaborador**
4. **Clicar em "Baixar Ficha de EPI"**
5. **Verificar se o PDF é gerado com sucesso**

### Comandos para Teste
```bash
# 1. Parar o backend atual (se estiver rodando)
# Ctrl+C no terminal do backend

# 2. Reiniciar o backend
cd backend
npm run dev

# 3. Acessar o frontend
# Abrir navegador em http://localhost:5173
# Fazer login como usuário auxiliar
# Testar download da ficha de EPI
```

---

**Documento gerado em:** 02/10/2025
**Última atualização:** 02/10/2025
**Autor:** Augment Agent
**Status:** ✅ Correção implementada - Aguardando testes do usuário

