# 🔍 AUDITORIA COMPLETA - PROGRAMAS SST (DESENVOLVIMENTO vs PRODUÇÃO)
## Relatório Técnico de Inconsistências e Sincronização

---

## 📋 **RESUMO EXECUTIVO**

**Status da Auditoria**: ❌ **CRÍTICO - MÚLTIPLAS INCONSISTÊNCIAS DETECTADAS**

**Ambiente Analisado**: 
- **Produção**: Servidor Contabo (147.93.146.61) - `/var/www/ssesmt`
- **Desenvolvimento**: Ambiente local atualizado

**Resultado**: A página Programas SST em produção está **significativamente desatualizada** em relação ao desenvolvimento, faltando correções críticas e funcionalidades implementadas.

---

## 🚨 **INCONSISTÊNCIAS CRÍTICAS IDENTIFICADAS**

### **1. BACKEND - Modelo PGR**

#### **❌ Campo unitId AUSENTE em Produção**
- **Arquivo**: `backend/src/models/PGR.js`
- **Status**: ⚠️ **DIVERGENTE - CRÍTICO**
- **Desenvolvimento**: Campo `unitId` presente (linhas 28-35)
- **Produção**: Campo `unitId` **AUSENTE**
- **Impacto**: PGRs não podem ser associados a unidades específicas
- **Ação Necessária**: Executar migration `20250827000001-add-unitId-to-pgrs.js`

#### **❌ Migration unitId AUSENTE em Produção**
- **Arquivo**: `backend/src/migrations/20250827000001-add-unitId-to-pgrs.js`
- **Status**: ⚠️ **DIVERGENTE - CRÍTICO**
- **Desenvolvimento**: Migration presente e funcional
- **Produção**: Migration **NÃO EXISTE**
- **Ação Necessária**: Copiar migration e executar

### **2. BACKEND - Serviço de Alertas PGR**

#### **❌ PGRAlertService AUSENTE em Produção**
- **Arquivo**: `backend/src/services/pgrAlertService.js`
- **Status**: ⚠️ **DIVERGENTE - CRÍTICO**
- **Desenvolvimento**: Serviço completo implementado (244 linhas)
- **Produção**: Arquivo **NÃO EXISTE**
- **Impacto**: Alertas de PGR não funcionam
- **Ação Necessária**: Copiar arquivo completo

#### **❌ Controller de Alertas DESATUALIZADO**
- **Arquivo**: `backend/src/controllers/alert.controller.js`
- **Status**: ⚠️ **DIVERGENTE - CRÍTICO**
- **Desenvolvimento**: Inclui funções para alertas de PGR
- **Produção**: Apenas alertas de EPI
- **Ação Necessária**: Atualizar com novas funções

#### **❌ Rotas de Alertas PGR AUSENTES**
- **Arquivo**: `backend/src/routes/alert.routes.js`
- **Status**: ⚠️ **DIVERGENTE - CRÍTICO**
- **Desenvolvimento**: Rotas `/pgr/pending` e `/pgr/stats`
- **Produção**: Rotas **NÃO EXISTEM**
- **Ação Necessária**: Adicionar novas rotas

### **3. FRONTEND - Página Programas SST**

#### **❌ Arquivo Principal SIGNIFICATIVAMENTE DESATUALIZADO**
- **Arquivo**: `frontend/src/pages/ProgramasSst.jsx`
- **Status**: ⚠️ **DIVERGENTE - CRÍTICO**
- **Desenvolvimento**: 469 linhas com correções completas
- **Produção**: 374 linhas (versão antiga)
- **Diferenças Identificadas**:
  - ❌ Correção de empresa forçada para `apple@gmail.com` **AUSENTE**
  - ❌ Lógica de `getCompanyId()` **DESATUALIZADA**
  - ❌ useEffect otimizado **AUSENTE**
  - ❌ Mapeamento correto de dados **AUSENTE**
- **Ação Necessária**: Substituir arquivo completo

#### **❌ Modal CreatePGR PARCIALMENTE DESATUALIZADO**
- **Arquivo**: `frontend/src/components/pgr/CreatePGRModal.jsx`
- **Status**: ⚠️ **DIVERGENTE - MODERADO**
- **Desenvolvimento**: Inclui lógica para unitId (não implementada no payload)
- **Produção**: Não inclui lógica para unitId
- **Diferenças**:
  - ❌ Campo `unitId` não enviado no payload (ambos ambientes)
  - ❌ Lógica de empresa corrigida **AUSENTE** em produção
- **Ação Necessária**: Atualizar e implementar unitId no payload

### **4. FRONTEND - Serviços**

#### **❌ Serviço de Alertas DESATUALIZADO**
- **Arquivo**: `frontend/src/services/alert.service.js`
- **Status**: ⚠️ **DIVERGENTE - CRÍTICO**
- **Desenvolvimento**: Inclui funções para alertas de PGR
- **Produção**: Apenas alertas de EPI
- **Ação Necessária**: Atualizar com novas funções

#### **❌ Sidebar DESATUALIZADA**
- **Arquivo**: `frontend/src/components/layout/Sidebar.jsx`
- **Status**: ⚠️ **DIVERGENTE - CRÍTICO**
- **Desenvolvimento**: Badge piscante para alertas de PGR
- **Produção**: Apenas alertas de EPI
- **Ação Necessária**: Atualizar com lógica de PGR

---

## ✅ **ARQUIVOS ALINHADOS**

### **1. Estrutura Básica**
- **Status**: ✅ **ALINHADO**
- **Arquivos**: Estrutura de diretórios básica mantida
- **Observação**: Estrutura geral está consistente

### **2. Dependências**
- **Status**: ✅ **ALINHADO**
- **Observação**: Não foram identificadas dependências faltantes

---

## 📊 **MATRIZ DE INCONSISTÊNCIAS**

| Arquivo | Desenvolvimento | Produção | Status | Prioridade |
|---------|----------------|----------|---------|------------|
| `backend/src/models/PGR.js` | Campo unitId presente | Campo unitId **AUSENTE** | ⚠️ DIVERGENTE | 🔴 CRÍTICA |
| `backend/src/services/pgrAlertService.js` | 244 linhas | **NÃO EXISTE** | ⚠️ DIVERGENTE | 🔴 CRÍTICA |
| `backend/src/controllers/alert.controller.js` | Funções PGR incluídas | Apenas EPI | ⚠️ DIVERGENTE | 🔴 CRÍTICA |
| `backend/src/routes/alert.routes.js` | Rotas PGR incluídas | Apenas EPI | ⚠️ DIVERGENTE | 🔴 CRÍTICA |
| `frontend/src/pages/ProgramasSst.jsx` | 469 linhas corrigidas | 374 linhas antigas | ⚠️ DIVERGENTE | 🔴 CRÍTICA |
| `frontend/src/components/pgr/CreatePGRModal.jsx` | Lógica empresa corrigida | Lógica antiga | ⚠️ DIVERGENTE | 🟡 MODERADA |
| `frontend/src/services/alert.service.js` | Funções PGR incluídas | Apenas EPI | ⚠️ DIVERGENTE | 🔴 CRÍTICA |
| `frontend/src/components/layout/Sidebar.jsx` | Badge PGR implementado | Apenas EPI | ⚠️ DIVERGENTE | 🔴 CRÍTICA |
| `backend/src/migrations/20250827000001-add-unitId-to-pgrs.js` | Migration presente | **NÃO EXISTE** | ⚠️ DIVERGENTE | 🔴 CRÍTICA |

---

## 🚀 **PLANO DE SINCRONIZAÇÃO OBRIGATÓRIO**

### **FASE 1: Backend Crítico (Ordem Obrigatória)**
1. **Copiar Migration unitId**
   ```bash
   # Copiar migration para produção
   scp backend/src/migrations/20250827000001-add-unitId-to-pgrs.js root@147.93.146.61:/var/www/ssesmt/backend/src/migrations/
   
   # Executar migration
   cd /var/www/ssesmt/backend && npm run migrate
   ```

2. **Copiar Serviço de Alertas PGR**
   ```bash
   scp backend/src/services/pgrAlertService.js root@147.93.146.61:/var/www/ssesmt/backend/src/services/
   ```

3. **Atualizar Controller de Alertas**
   ```bash
   scp backend/src/controllers/alert.controller.js root@147.93.146.61:/var/www/ssesmt/backend/src/controllers/
   ```

4. **Atualizar Rotas de Alertas**
   ```bash
   scp backend/src/routes/alert.routes.js root@147.93.146.61:/var/www/ssesmt/backend/src/routes/
   ```

5. **Atualizar Modelo PGR**
   ```bash
   scp backend/src/models/PGR.js root@147.93.146.61:/var/www/ssesmt/backend/src/models/
   ```

### **FASE 2: Frontend Crítico**
1. **Atualizar Página Principal**
   ```bash
   scp frontend/src/pages/ProgramasSst.jsx root@147.93.146.61:/var/www/ssesmt/frontend/src/pages/
   ```

2. **Atualizar Modal CreatePGR**
   ```bash
   scp frontend/src/components/pgr/CreatePGRModal.jsx root@147.93.146.61:/var/www/ssesmt/frontend/src/components/pgr/
   ```

3. **Atualizar Serviço de Alertas**
   ```bash
   scp frontend/src/services/alert.service.js root@147.93.146.61:/var/www/ssesmt/frontend/src/services/
   ```

4. **Atualizar Sidebar**
   ```bash
   scp frontend/src/components/layout/Sidebar.jsx root@147.93.146.61:/var/www/ssesmt/frontend/src/components/layout/
   ```

### **FASE 3: Restart e Validação**
```bash
# Reiniciar backend
pm2 restart ssesmt-backend

# Rebuild frontend
cd /var/www/ssesmt/frontend && npm run build

# Reiniciar nginx
systemctl reload nginx
```

---

## 🧪 **TESTES DE VALIDAÇÃO OBRIGATÓRIOS**

### **1. Testes Backend**
```bash
# Testar API de alertas PGR
curl -H "Authorization: Bearer [TOKEN]" https://app.ssesmt.com.br/api/alerts/pgr/pending

# Testar API combinada
curl -H "Authorization: Bearer [TOKEN]" https://app.ssesmt.com.br/api/alerts/pending?includeTypes=all
```

### **2. Testes Frontend**
- ✅ Página Programas SST carrega sem erros
- ✅ Modal de criação de PGR funciona
- ✅ Sidebar mostra badges de alertas PGR
- ✅ Empresa correta é selecionada para usuário apple@gmail.com

### **3. Testes de Integração**
- ✅ PGRs são criados com unitId correto
- ✅ Alertas de PGR aparecem na sidebar
- ✅ Filtros por unidade funcionam

---

## 🎯 **IMPACTO DA SINCRONIZAÇÃO**

### **Funcionalidades que serão RESTAURADAS:**
1. ✅ Criação de PGRs com associação correta à unidade
2. ✅ Alertas automáticos de PGR próximos ao vencimento
3. ✅ Badge piscante na sidebar para alertas de PGR
4. ✅ Correção do bug de empresa incorreta
5. ✅ Fluxo completo de salvamento otimizado

### **Riscos Mitigados:**
1. ✅ PGRs não associados à unidade correta
2. ✅ Alertas de vencimento não funcionando
3. ✅ Interface com bugs de carregamento
4. ✅ Dados inconsistentes entre ambientes

---

## 🏆 **CONCLUSÃO DA AUDITORIA**

**Status Final**: ❌ **PRODUÇÃO CRÍTICA DESATUALIZADA**

**Resumo**: A produção está executando uma versão **significativamente antiga** da página Programas SST, faltando:
- ✅ **8 arquivos** precisam ser atualizados
- ✅ **1 migration** precisa ser executada  
- ✅ **Múltiplas correções críticas** ausentes

**Ação Imediata Necessária**: Deploy completo seguindo o plano de sincronização para restaurar funcionalidade completa.

**Tempo Estimado**: 30-45 minutos para sincronização completa.

**Risco Atual**: 🔴 **ALTO** - Funcionalidades críticas não estão disponíveis em produção.
