# ✅ TESTE DO FRONTEND - SISTEMA DE AUXILIARES

## 🎯 **CHECKLIST DE TESTES**

### **1. 🔐 AUTENTICAÇÃO E REDIRECIONAMENTO**

#### **Teste 1.1: Login de Usuário Common**
- [ ] Fazer login com usuário common (behringer@example.com / 123456)
- [ ] Verificar redirecionamento para `/employees`
- [ ] Verificar se menu "Gerenciar Auxiliares" está visível
- [ ] Verificar badge "Técnico" no perfil

#### **Teste 1.2: Login de Usuário Auxiliar (após criar)**
- [ ] Fazer login com auxiliar criado
- [ ] Verificar redirecionamento automático para `/employees`
- [ ] Verificar menu simplificado (apenas "Funcionários")
- [ ] Verificar badge "Auxiliar" no perfil
- [ ] Tentar acessar outras páginas (deve redirecionar para `/employees`)

### **2. 🎨 INTERFACE DE GERENCIAMENTO**

#### **Teste 2.1: Página Gerenciar Auxiliares**
- [ ] Acessar `/gerenciar-auxiliares`
- [ ] Verificar layout responsivo
- [ ] Verificar estado vazio (sem auxiliares)
- [ ] Verificar botão "Novo Auxiliar"

#### **Teste 2.2: Modal Criar Auxiliar**
- [ ] Abrir modal de criação
- [ ] Verificar campos obrigatórios
- [ ] Verificar validação de email
- [ ] Verificar validação de senha (mínimo 6 caracteres)
- [ ] Verificar seleção de unidades
- [ ] Verificar carregamento de unidades

#### **Teste 2.3: Modal Editar Auxiliar**
- [ ] Editar auxiliar existente
- [ ] Verificar informações pré-preenchidas
- [ ] Alterar unidades permitidas
- [ ] Verificar resumo das alterações

### **3. 🔧 FUNCIONALIDADES**

#### **Teste 3.1: CRUD de Auxiliares**
- [ ] **Criar:** Novo auxiliar com dados válidos
- [ ] **Listar:** Visualizar auxiliares criados
- [ ] **Editar:** Alterar unidades do auxiliar
- [ ] **Ativar/Desativar:** Toggle de status

#### **Teste 3.2: Validações**
- [ ] Campos obrigatórios funcionando
- [ ] Validação de email
- [ ] Validação de senha
- [ ] Seleção mínima de 1 unidade
- [ ] Mensagens de erro apropriadas

#### **Teste 3.3: Estados de Loading**
- [ ] Loading ao carregar unidades
- [ ] Loading ao criar auxiliar
- [ ] Loading ao editar auxiliar
- [ ] Loading ao alterar status

### **4. 🎯 INTEGRAÇÃO COM BACKEND**

#### **Teste 4.1: APIs Funcionando**
- [ ] GET `/api/auxiliares` - Listar auxiliares
- [ ] POST `/api/auxiliares` - Criar auxiliar
- [ ] PUT `/api/auxiliares/:id/units` - Editar unidades
- [ ] PATCH `/api/auxiliares/:id/status` - Toggle status
- [ ] GET `/api/units` - Listar unidades

#### **Teste 4.2: Tratamento de Erros**
- [ ] Erro ao criar auxiliar (email duplicado)
- [ ] Erro de conexão com backend
- [ ] Mensagens de erro amigáveis
- [ ] Toasts de sucesso/erro

### **5. 📱 RESPONSIVIDADE**

#### **Teste 5.1: Desktop (1920x1080)**
- [ ] Layout da página principal
- [ ] Modais centralizados
- [ ] Tabela responsiva
- [ ] Sidebar funcionando

#### **Teste 5.2: Mobile (375x667)**
- [ ] Menu mobile funcionando
- [ ] Modais adaptados
- [ ] Formulários responsivos
- [ ] Navegação touch-friendly

### **6. 🔒 SEGURANÇA E PERMISSÕES**

#### **Teste 6.1: Controle de Acesso**
- [ ] Apenas usuários Common podem gerenciar auxiliares
- [ ] Auxiliares não veem menu de gerenciamento
- [ ] Redirecionamento automático para auxiliares
- [ ] Proteção de rotas funcionando

#### **Teste 6.2: Isolamento de Dados**
- [ ] Common vê apenas seus auxiliares
- [ ] Auxiliares veem apenas unidades permitidas
- [ ] Filtros automáticos funcionando

---

## 🚀 **COMANDOS PARA TESTE**

### **Iniciar Serviços**
```bash
# Backend
cd backend && node src/server.js

# Frontend  
npm run dev
```

### **URLs de Teste**
- **Frontend:** http://localhost:5175
- **Backend:** http://localhost:5001
- **Login:** behringer@example.com / 123456

### **Dados de Teste**
```javascript
// ⚠️ IMPORTANTE: Use emails únicos! Já existe: auxiliar@example.com

// Auxiliares de Teste (use emails diferentes)
{
  name: "João Silva Auxiliar",
  email: "joao.auxiliar@teste.com",
  password: "123456",
  phone: "11999999999",
  unitIds: ["id-da-unidade"]
}

{
  name: "Maria Santos",
  email: "maria.santos@auxiliar.com",
  password: "123456",
  phone: "11888888888"
}

{
  name: "Pedro Costa",
  email: "pedro.costa@helper.com",
  password: "123456",
  phone: "11777777777"
}
```

### **🚨 SOLUÇÃO PARA ERRO "Email já está em uso"**
1. **Use emails únicos** - Não reutilize emails existentes
2. **Geração automática** - Digite o nome primeiro, o email será sugerido
3. **Botão refresh** - Use o botão 🔄 para gerar novo email baseado no nome
4. **Emails existentes no banco:**
   - auxiliar@example.com ❌ (já existe)
   - admin@ssesmt.com ❌ (já existe)
   - behringer@example.com ❌ (já existe)

---

## ✅ **RESULTADO ESPERADO**

Após todos os testes, o sistema deve:

1. **✅ Autenticar** usuários corretamente
2. **✅ Redirecionar** baseado no tipo de usuário  
3. **✅ Permitir** criação e gerenciamento de auxiliares
4. **✅ Restringir** acesso de auxiliares adequadamente
5. **✅ Funcionar** responsivamente em todos os dispositivos
6. **✅ Integrar** perfeitamente com o backend
7. **✅ Manter** segurança e isolamento de dados

---

**🎉 Sistema de Auxiliares Frontend Implementado com Sucesso!**
