# 🔧 PLANO DE CORREÇÕES - SSESMT

## 📊 **RESUMO EXECUTIVO**

A aplicação SSESMT possui uma **arquitetura sólida** mas apresenta **vulnerabilidades críticas** que requerem correção imediata. Este documento detalha todas as correções necessárias organizadas por prioridade.

---

## 🚨 **CORREÇÕES CRÍTICAS (IMPLEMENTAR IMEDIATAMENTE)**

### **1. REMOVER CREDENCIAIS EXPOSTAS** 🔴

**Problema:** Arquivos `.env` commitados no repositório com credenciais reais

**Ação Imediata:**
```bash
# 1. Remover arquivos sensíveis do repositório
git rm --cached backend/.env
git rm --cached .env
git rm --cached backend/.env.backup.20250608_140407

# 2. Adicionar ao .gitignore (já está correto)
echo "backend/.env" >> .gitignore
echo ".env" >> .gitignore

# 3. Commit das alterações
git add .gitignore
git commit -m "🔒 Remove credenciais expostas e atualiza .gitignore"
```

**Regenerar Chaves de Segurança:**
```bash
# Gerar nova JWT secret
openssl rand -base64 64

# Gerar nova chave de criptografia
openssl rand -base64 32

# Gerar nova master key para criptografia avançada
openssl rand -hex 32
```

### **2. CORRIGIR ARMAZENAMENTO INSEGURO NO FRONTEND** 🔴

**Problema:** Tokens JWT no localStorage (vulnerável a XSS)

**Solução:** Implementar armazenamento seguro

### **3. REMOVER LOGS SENSÍVEIS** 🔴

**Problema:** Console.log com informações sensíveis em produção

**Solução:** Implementar sistema de logs condicional

### **4. CONFIGURAR CORS RESTRITIVO** 🟡

**Problema:** CORS muito permissivo para produção

**Solução:** Configuração baseada em ambiente

---

## 🔧 **CORREÇÕES DE MÉDIA PRIORIDADE**

### **5. MELHORAR VALIDAÇÃO DE ENTRADA** 🟡

**Problema:** Validação inconsistente em algumas rotas

### **6. IMPLEMENTAR RATE LIMITING MAIS RIGOROSO** 🟡

**Problema:** Rate limiting básico pode ser insuficiente

### **7. MELHORAR TRATAMENTO DE ERROS** 🟡

**Problema:** Alguns erros podem vazar informações sensíveis

---

## 📋 **CHECKLIST DE IMPLEMENTAÇÃO**

### **FASE 1 - CRÍTICA (Hoje)**
- [ ] Remover arquivos .env do repositório
- [ ] Regenerar todas as chaves de segurança
- [ ] Implementar armazenamento seguro no frontend
- [ ] Remover logs sensíveis
- [ ] Configurar CORS restritivo

### **FASE 2 - ALTA PRIORIDADE (Esta Semana)**
- [ ] Melhorar validação de entrada
- [ ] Implementar rate limiting rigoroso
- [ ] Melhorar tratamento de erros
- [ ] Implementar monitoramento de segurança

### **FASE 3 - MELHORIAS (Próximas Semanas)**
- [ ] Implementar 2FA
- [ ] Melhorar sistema de auditoria
- [ ] Otimizar performance
- [ ] Implementar testes automatizados

---

## 🛠️ **IMPLEMENTAÇÃO DETALHADA**

### **1. Armazenamento Seguro no Frontend**

**Problema Atual:**
```javascript
// INSEGURO - localStorage acessível via XSS
localStorage.setItem('token', response.data.accessToken);
localStorage.setItem('user', JSON.stringify(response.data.user));
```

**Solução Segura:**
```javascript
// SEGURO - httpOnly cookies + sessionStorage criptografado
const secureStorage = {
  setToken: (token) => {
    // Usar httpOnly cookie para token (ideal)
    // Ou sessionStorage como alternativa
    sessionStorage.setItem('token', token);
  },
  
  setUser: (user) => {
    // Criptografar dados do usuário
    const encryptedUser = CryptoJS.AES.encrypt(
      JSON.stringify(user),
      process.env.REACT_APP_ENCRYPTION_KEY
    ).toString();
    sessionStorage.setItem('user', encryptedUser);
  },
  
  getUser: () => {
    const encryptedUser = sessionStorage.getItem('user');
    if (!encryptedUser) return null;
    
    try {
      const bytes = CryptoJS.AES.decrypt(encryptedUser, process.env.REACT_APP_ENCRYPTION_KEY);
      return JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
    } catch {
      return null;
    }
  }
};
```

### **2. Sistema de Logs Condicional**

**Problema Atual:**
```javascript
// PROBLEMA - logs em produção
console.log('Authorization header:', req.headers.authorization);
console.log('User:', user ? `${user.email} (${user.type})` : 'null');
```

**Solução Segura:**
```javascript
// SEGURO - logs condicionais
const logger = {
  debug: (message, data = {}) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[DEBUG] ${message}`, data);
    }
  },
  
  info: (message, data = {}) => {
    console.log(`[INFO] ${message}`, process.env.NODE_ENV === 'development' ? data : '');
  },
  
  warn: (message, data = {}) => {
    console.warn(`[WARN] ${message}`, data);
  },
  
  error: (message, error = {}) => {
    console.error(`[ERROR] ${message}`, {
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

// Uso seguro
logger.debug('User authenticated', { userId: user.id, email: user.email });
logger.info('Login successful', { userId: user.id });
```

### **3. CORS Restritivo**

**Problema Atual:**
```javascript
// PROBLEMA - CORS muito permissivo
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://192.168.1.94:5173',
  'http://192.168.1.94:5174'
];
```

**Solução Segura:**
```javascript
// SEGURO - CORS baseado em ambiente
const corsOptions = {
  origin: function (origin, callback) {
    // Permitir requisições sem origin apenas em desenvolvimento
    if (!origin && process.env.NODE_ENV === 'development') {
      return callback(null, true);
    }

    const allowedOrigins = process.env.NODE_ENV === 'production'
      ? (process.env.CORS_ORIGIN || '').split(',').filter(Boolean)
      : [
          'http://localhost:5173',
          'http://localhost:5174',
          'http://127.0.0.1:5173',
          'http://127.0.0.1:5174'
        ];

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Não permitido pelo CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 200
};
```

---

## 🔍 **VERIFICAÇÕES DE SEGURANÇA**

### **Checklist de Segurança:**
- [ ] Nenhum arquivo .env no repositório
- [ ] Todas as chaves regeneradas
- [ ] Tokens não no localStorage
- [ ] Logs sensíveis removidos
- [ ] CORS restritivo configurado
- [ ] Rate limiting ativo
- [ ] Validação de entrada robusta
- [ ] Tratamento de erros seguro

### **Testes de Segurança:**
```bash
# 1. Verificar arquivos sensíveis
find . -name "*.env*" -not -name "*.example" | grep -v node_modules

# 2. Verificar logs sensíveis
grep -r "console.log.*password\|console.log.*token\|console.log.*secret" --include="*.js" .

# 3. Verificar localStorage
grep -r "localStorage.setItem.*token\|localStorage.setItem.*password" --include="*.js" .
```

---

## 📞 **PRÓXIMOS PASSOS**

1. **Implementar correções críticas imediatamente**
2. **Testar todas as funcionalidades após correções**
3. **Executar testes de segurança**
4. **Documentar mudanças**
5. **Treinar equipe sobre práticas seguras**

---

**⚠️ IMPORTANTE:** Estas correções são **CRÍTICAS** para a segurança da aplicação. Implementar imediatamente antes de qualquer deploy em produção.
