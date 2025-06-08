# 🚀 GUIA DE IMPLEMENTAÇÃO - MELHORIAS SSESMT

## 📋 **CHECKLIST DE IMPLEMENTAÇÃO IMEDIATA**

### **🔴 CRÍTICO - Implementar Hoje**

#### **1. Remover Credenciais Hardcoded**
```bash
# 1. Remover arquivo de configuração exposto
git rm backend/config/config.json
git commit -m "Remove exposed database credentials"

# 2. Adicionar ao .gitignore
echo "backend/config/config.json" >> .gitignore
echo "backend/.env" >> .gitignore

# 3. Criar arquivo de configuração seguro
cp backend/.env.example backend/.env
```

#### **2. Configurar Variáveis de Ambiente Seguras**
```bash
# backend/.env (NUNCA commitar este arquivo)
# Gerar JWT secret seguro
JWT_SECRET=$(openssl rand -base64 64)

# Configurações de banco seguras
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ssesmt_prod
DB_USER=ssesmt_user
DB_PASSWORD=$(openssl rand -base64 32)

# Chave de criptografia
ENCRYPTION_KEY=$(openssl rand -base64 32)

# Configurações de produção
NODE_ENV=production
CORS_ORIGIN=https://seu-dominio.com
```

#### **3. Atualizar Configuração do Banco**
```javascript
// backend/src/config/database.js - SUBSTITUIR COMPLETAMENTE
const { Sequelize } = require('sequelize');
require('dotenv').config();

// Validar variáveis obrigatórias
const requiredEnvVars = ['DB_NAME', 'DB_USER', 'DB_PASSWORD', 'DB_HOST'];
requiredEnvVars.forEach(envVar => {
  if (!process.env[envVar]) {
    throw new Error(`Variável de ambiente obrigatória não encontrada: ${envVar}`);
  }
});

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development' ? console.log : false,
    pool: {
      max: 20,
      min: 5,
      acquire: 30000,
      idle: 10000
    },
    dialectOptions: {
      ssl: process.env.NODE_ENV === 'production' ? {
        require: true,
        rejectUnauthorized: false
      } : false
    }
  }
);

module.exports = { sequelize };
```

#### **4. Implementar Rate Limiting Básico**
```bash
# Instalar dependências
cd backend
npm install express-rate-limit express-slow-down
```

```javascript
// backend/src/middleware/rateLimiting.js - CRIAR ARQUIVO
const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');

// Rate limiter para login
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // máximo 5 tentativas
  message: {
    success: false,
    message: 'Muitas tentativas de login. Tente novamente em 15 minutos.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter geral para API
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 100, // máximo 100 requisições por minuto
  message: {
    success: false,
    message: 'Muitas requisições. Tente novamente em 1 minuto.'
  }
});

// Slow down para requisições frequentes
const speedLimiter = slowDown({
  windowMs: 1 * 60 * 1000, // 1 minuto
  delayAfter: 50, // permitir 50 requisições por minuto sem delay
  delayMs: 500 // adicionar 500ms de delay para cada requisição adicional
});

module.exports = { loginLimiter, apiLimiter, speedLimiter };
```

#### **5. Atualizar Server.js com Segurança**
```javascript
// backend/src/server.js - ADICIONAR APÓS AS IMPORTAÇÕES
const { loginLimiter, apiLimiter, speedLimiter } = require('./middleware/rateLimiting');

// SUBSTITUIR configuração CORS existente
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// ADICIONAR rate limiting
app.use('/api/', speedLimiter);
app.use('/api/', apiLimiter);
app.use('/api/auth/login', loginLimiter);

// ADICIONAR headers de segurança
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));
```

#### **6. Remover Logs de Debug**
```javascript
// backend/src/middleware/auth.js - SUBSTITUIR função authenticate
exports.authenticate = (req, res, next) => {
  passport.authenticate('jwt', { session: false }, (err, user, info) => {
    if (err) {
      return next(err);
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    req.user = user;
    next();
  })(req, res, next);
};
```

---

### **🟠 ALTA PRIORIDADE - Implementar Esta Semana**

#### **1. Sistema de Auditoria Básico**
```bash
# Instalar dependências
npm install winston winston-daily-rotate-file
```

```javascript
// backend/src/utils/logger.js - CRIAR ARQUIVO
const winston = require('winston');
const DailyRotateFile = require('winston-daily-rotate-file');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'ssesmt-api' },
  transports: [
    new DailyRotateFile({
      filename: 'logs/error-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxSize: '20m',
      maxFiles: '14d'
    }),
    new DailyRotateFile({
      filename: 'logs/combined-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d'
    })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

module.exports = logger;
```

#### **2. Middleware de Auditoria**
```javascript
// backend/src/middleware/audit.js - CRIAR ARQUIVO
const logger = require('../utils/logger');

const auditMiddleware = (action) => {
  return (req, res, next) => {
    const auditData = {
      userId: req.user?.id,
      userEmail: req.user?.email,
      action,
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString()
    };

    // Log da ação
    logger.info('USER_ACTION', auditData);

    // Continuar com a requisição
    next();
  };
};

module.exports = auditMiddleware;
```

#### **3. Validação Robusta de Entrada**
```bash
# Instalar dependências
npm install joi express-validator dompurify jsdom
```

```javascript
// backend/src/middleware/validation.js - CRIAR ARQUIVO
const Joi = require('joi');
const DOMPurify = require('dompurify');
const { JSDOM } = require('jsdom');

const window = new JSDOM('').window;
const purify = DOMPurify(window);

// Schemas de validação
const schemas = {
  employee: Joi.object({
    name: Joi.string().min(2).max(100).required(),
    matricula: Joi.string().min(1).max(50).required(),
    setor: Joi.string().min(2).max(100).required(),
    funcao: Joi.string().min(2).max(100).required(),
    admissao: Joi.date().required(),
    status: Joi.string().valid('ativo', 'afastado', 'desligado').required()
  }),
  
  equipment: Joi.object({
    ca: Joi.string().min(1).max(20).required(),
    description: Joi.string().min(2).max(200).required(),
    protectionType: Joi.string().max(100).optional()
  }),
  
  user: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).pattern(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/
    ).required(),
    type: Joi.string().valid('master', 'common').required()
  })
};

// Middleware de validação
const validate = (schemaName) => {
  return (req, res, next) => {
    const schema = schemas[schemaName];
    if (!schema) {
      return res.status(500).json({
        success: false,
        message: 'Schema de validação não encontrado'
      });
    }

    // Sanitizar dados de entrada
    const sanitizedBody = {};
    for (const [key, value] of Object.entries(req.body)) {
      if (typeof value === 'string') {
        sanitizedBody[key] = purify.sanitize(value, { 
          ALLOWED_TAGS: [],
          ALLOWED_ATTR: []
        });
      } else {
        sanitizedBody[key] = value;
      }
    }

    // Validar dados
    const { error, value } = schema.validate(sanitizedBody, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Dados inválidos',
        errors: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }

    req.body = value;
    next();
  };
};

module.exports = { validate, schemas };
```

#### **4. Melhorar Segurança de Senhas**
```javascript
// backend/src/utils/passwordSecurity.js - CRIAR ARQUIVO
const bcrypt = require('bcrypt');
const zxcvbn = require('zxcvbn');

class PasswordSecurity {
  static async hashPassword(password) {
    const saltRounds = 12;
    return await bcrypt.hash(password, saltRounds);
  }

  static async verifyPassword(password, hash) {
    return await bcrypt.compare(password, hash);
  }

  static validatePasswordStrength(password, userInfo = {}) {
    const result = zxcvbn(password, [
      userInfo.email,
      userInfo.name,
      'ssesmt',
      'seguranca',
      'trabalho'
    ]);

    return {
      score: result.score, // 0-4
      isStrong: result.score >= 3,
      feedback: result.feedback,
      crackTime: result.crack_times_display.offline_slow_hashing_1e4_per_second
    };
  }

  static generateSecurePassword(length = 16) {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    
    return password;
  }
}

module.exports = PasswordSecurity;
```

#### **5. Implementar HTTPS e Headers de Segurança**
```javascript
// backend/src/middleware/security.js - CRIAR ARQUIVO
const helmet = require('helmet');

const securityMiddleware = (app) => {
  // Headers de segurança
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'"],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"]
      }
    },
    crossOriginEmbedderPolicy: false,
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true
    },
    noSniff: true,
    frameguard: { action: 'deny' },
    xssFilter: true,
    referrerPolicy: { policy: 'same-origin' }
  }));

  // Remover header X-Powered-By
  app.disable('x-powered-by');

  // Header customizado
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });
};

module.exports = securityMiddleware;
```

---

### **🟡 MÉDIA PRIORIDADE - Implementar Este Mês**

#### **1. Monitoramento de Segurança**
```javascript
// backend/src/services/securityMonitor.js - CRIAR ARQUIVO
const logger = require('../utils/logger');

class SecurityMonitor {
  static async detectSuspiciousActivity(req, action) {
    const suspiciousPatterns = [
      { pattern: /admin|root|test|demo/i, field: 'email', risk: 'medium' },
      { pattern: /script|javascript|vbscript/i, field: 'any', risk: 'high' },
      { pattern: /<[^>]*>/g, field: 'any', risk: 'medium' }
    ];

    const alerts = [];

    // Verificar padrões suspeitos
    for (const pattern of suspiciousPatterns) {
      if (pattern.field === 'any') {
        const bodyStr = JSON.stringify(req.body);
        if (pattern.pattern.test(bodyStr)) {
          alerts.push({
            type: 'SUSPICIOUS_INPUT',
            risk: pattern.risk,
            pattern: pattern.pattern.toString(),
            action,
            userId: req.user?.id,
            ip: req.ip
          });
        }
      }
    }

    // Log alertas
    if (alerts.length > 0) {
      logger.warn('SECURITY_ALERT', {
        alerts,
        timestamp: new Date().toISOString(),
        userAgent: req.get('User-Agent')
      });
    }

    return alerts;
  }

  static async logFailedLogin(email, ip, reason) {
    logger.warn('LOGIN_FAILED', {
      email,
      ip,
      reason,
      timestamp: new Date().toISOString()
    });

    // Verificar tentativas múltiplas
    // Implementar lógica de detecção de brute force
  }
}

module.exports = SecurityMonitor;
```

---

## 🔧 **COMANDOS DE IMPLEMENTAÇÃO RÁPIDA**

### **Script de Setup Automático**
```bash
#!/bin/bash
# setup-security.sh

echo "🔒 Configurando segurança do SSESMT..."

# 1. Instalar dependências de segurança
cd backend
npm install express-rate-limit express-slow-down winston winston-daily-rotate-file joi dompurify jsdom zxcvbn

# 2. Criar diretórios necessários
mkdir -p logs
mkdir -p config/secure

# 3. Gerar chaves seguras
echo "Gerando chaves de segurança..."
JWT_SECRET=$(openssl rand -base64 64)
ENCRYPTION_KEY=$(openssl rand -base64 32)
DB_PASSWORD=$(openssl rand -base64 16)

# 4. Criar arquivo .env seguro
cat > .env << EOF
NODE_ENV=production
PORT=5001

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ssesmt_prod
DB_USER=ssesmt_user
DB_PASSWORD=$DB_PASSWORD

# Security
JWT_SECRET=$JWT_SECRET
JWT_EXPIRES_IN=1h
JWT_REFRESH_EXPIRES_IN=7d
ENCRYPTION_KEY=$ENCRYPTION_KEY

# CORS
CORS_ORIGIN=https://seu-dominio.com

# Logs
LOG_LEVEL=info
EOF

echo "✅ Configuração de segurança concluída!"
echo "⚠️  IMPORTANTE: Revise o arquivo .env e ajuste as configurações conforme necessário"
echo "🔑 Chaves geradas automaticamente - mantenha-as seguras!"
```

### **Checklist de Verificação**
```bash
# Verificar se as melhorias foram implementadas
echo "🔍 Verificando implementação de segurança..."

# 1. Verificar se credenciais foram removidas
if grep -r "password.*postgres" backend/config/ 2>/dev/null; then
  echo "❌ Credenciais ainda expostas em config/"
else
  echo "✅ Credenciais removidas do código"
fi

# 2. Verificar se .env existe
if [ -f "backend/.env" ]; then
  echo "✅ Arquivo .env configurado"
else
  echo "❌ Arquivo .env não encontrado"
fi

# 3. Verificar se logs de debug foram removidos
if grep -r "console.log.*Authorization" backend/src/ 2>/dev/null; then
  echo "❌ Logs de debug ainda presentes"
else
  echo "✅ Logs de debug removidos"
fi

echo "🔒 Verificação de segurança concluída!"
```

---

*Este guia deve ser seguido passo a passo para garantir a implementação segura das melhorias identificadas.*
