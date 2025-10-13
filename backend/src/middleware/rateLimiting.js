const rateLimit = require('express-rate-limit');

/**
 * Rate limiting para login - AJUSTADO para ser menos restritivo
 */
const loginLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutos (reduzido de 15)
  max: process.env.NODE_ENV === 'production' ? 8 : 10, // PRODUÇÃO: 8 tentativas, DEV: 10 (aumentado de 3)
  message: {
    success: false,
    message: 'Muitas tentativas de login. Tente novamente em 10 minutos.',
    retryAfter: 10 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Não contar logins bem-sucedidos
  skipFailedRequests: false, // Contar tentativas falhadas
  // Usar IP + EMAIL para evitar bloqueios cruzados
  keyGenerator: (req) => {
    const ip = req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
    const email = req.body?.email || 'unknown';
    return `login:${ip}:${email}`;
  },
  // Pular rate limiting apenas em desenvolvimento
  skip: (req) => {
    return process.env.NODE_ENV === 'development';
  },
  // Handler customizado para tentativas excessivas
  handler: (req, res) => {
    const monitoringService = require('../services/monitoring.service');

    // Capturar evento de segurança apenas se não for desenvolvimento
    if (process.env.NODE_ENV === 'production') {
      monitoringService.captureSecurityEvent('excessive_login_attempts', {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        email: req.body?.email,
        timestamp: new Date().toISOString()
      });
    }

    // Log detalhado para debugging
    console.warn(`🚨 Rate limit atingido para IP: ${req.ip}, Email: ${req.body?.email}`);
    console.warn(`🔍 Chave de rate limit: login:${req.ip}:${req.body?.email || 'unknown'}`);

    res.status(429).json({
      success: false,
      message: `Muitas tentativas de login para ${req.body?.email || 'este email'}. Tente novamente em 10 minutos.`,
      retryAfter: 10 * 60,
      remainingTime: '10 minutos',
      email: req.body?.email
    });
  }
});

/**
 * Rate limiting para APIs gerais - AJUSTADO para uso normal
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: process.env.NODE_ENV === 'production' ? 500 : 1000, // PRODUÇÃO: 500 req, DEV: 1000 (aumentado significativamente)
  message: {
    success: false,
    message: 'Muitas requisições. Tente novamente em 15 minutos.',
    retryAfter: 15 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Se usuário autenticado, usar ID do usuário para limite individual
    if (req.user && req.user.id) {
      return `user:${req.user.id}`;
    }
    return req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
  },
  skip: (req) => {
    return process.env.NODE_ENV === 'development';
  },
  // Handler customizado para monitoramento
  handler: (req, res) => {
    const monitoringService = require('../services/monitoring.service');

    monitoringService.captureSecurityEvent('api_rate_limit_exceeded', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      endpoint: req.path,
      method: req.method,
      timestamp: new Date().toISOString()
    });

    res.status(429).json({
      success: false,
      message: 'Muitas requisições. Tente novamente em 15 minutos.',
      retryAfter: 15 * 60
    });
  }
});

/**
 * Rate limiting para operações críticas
 */
const criticalLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutos
  max: 20, // Máximo 20 operações críticas por IP
  message: {
    success: false,
    message: 'Muitas operações críticas. Tente novamente em 5 minutos.',
    retryAfter: 5 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
  },
  skip: (req) => {
    if (process.env.NODE_ENV === 'development') {
      return true; // Desabilitar completamente em desenvolvimento
    }
    return false;
  }
});

/**
 * Rate limiting para upload de arquivos
 */
const uploadLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutos
  max: 10, // Máximo 10 uploads por IP
  message: {
    success: false,
    message: 'Muitos uploads. Tente novamente em 10 minutos.',
    retryAfter: 10 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
  }
});

/**
 * Rate limiting para geração de relatórios
 */
const reportLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutos
  max: 5, // Máximo 5 relatórios por IP
  message: {
    success: false,
    message: 'Muitos relatórios gerados. Tente novamente em 5 minutos.',
    retryAfter: 5 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
  },
  skip: (req) => {
    if (process.env.NODE_ENV === 'development') {
      return true; // Desabilitar completamente em desenvolvimento
    }
    return false;
  }
});

/**
 * Rate limiting por usuário autenticado
 */
const createUserBasedLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message,
      retryAfter: Math.floor(windowMs / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      // Se usuário autenticado, usar ID do usuário, senão usar IP
      if (req.user && req.user.id) {
        return `user:${req.user.id}`;
      }
      return req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
    },
    skip: (req) => {
      if (process.env.NODE_ENV === 'development') {
        return true; // Pular em desenvolvimento
      }
      return false;
    }
  });
};

/**
 * Rate limiting específico para diferentes tipos de usuário
 */
const userTypeLimiter = (req, res, next) => {
  if (!req.user) {
    return next();
  }

  const limits = {
    master: { windowMs: 15 * 60 * 1000, max: 2000 }, // Master: 2000 req/15min (aumentado)
    admin: { windowMs: 15 * 60 * 1000, max: 1500 },  // Admin: 1500 req/15min (aumentado)
    common: { windowMs: 15 * 60 * 1000, max: 1000 }  // Common: 1000 req/15min (aumentado significativamente)
  };

  const userLimit = limits[req.user.type] || limits.common;

  const limiter = createUserBasedLimiter(
    userLimit.windowMs,
    userLimit.max,
    `Limite de requisições excedido para usuário ${req.user.type}`
  );

  return limiter(req, res, next);
};

/**
 * Middleware para detectar comportamento suspeito
 */
const suspiciousActivityDetector = (req, res, next) => {
  // Pular detecção em desenvolvimento
  if (process.env.NODE_ENV === 'development') {
    return next();
  }

  const userAgent = req.get('User-Agent') || '';
  const ip = req.ip || req.connection.remoteAddress;

  // Detectar bots maliciosos
  const suspiciousPatterns = [
    /bot/i,
    /crawler/i,
    /spider/i,
    /scraper/i,
    // /curl/i, // REMOVIDO - Bloqueava apps móveis
    /wget/i,
    /python-requests/i
  ];

  // Bots legítimos permitidos
  const legitimateBots = [
    /SSESMT-Mobile/i, // App oficial SSESMT
    /React Native/i,  // React Native apps
    /okhttp/i,        // Android HTTP client
    /CFNetwork/i,     // iOS HTTP client
    /googlebot/i,
    /bingbot/i,
    /slurp/i,
    /duckduckbot/i
  ];

  // Verificar se é um app mobile legítimo
  const isMobileApp = legitimateBots.some(pattern => pattern.test(userAgent)) ||
                      userAgent.includes('Mobile') ||
                      userAgent.includes('Android') ||
                      userAgent.includes('iPhone') ||
                      userAgent.includes('iPad');

  const isSuspiciousBot = suspiciousPatterns.some(pattern => pattern.test(userAgent)) &&
                         !legitimateBots.some(pattern => pattern.test(userAgent)) &&
                         !isMobileApp;

  if (isSuspiciousBot) {
    // Log removido por segurança
    return res.status(403).json({
      success: false,
      message: 'Acesso negado'
    });
  }

  next();
};

/**
 * Rate limiting EXTREMAMENTE RIGOROSO para recuperação de senha
 */
const passwordRecoveryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 HORA
  max: process.env.NODE_ENV === 'production' ? 2 : 5, // PRODUÇÃO: 2 tentativas/hora, DEV: 5
  message: {
    success: false,
    message: 'Muitas tentativas de recuperação de senha. Tente novamente em 1 hora.',
    retryAfter: 60 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Combinar IP + email para maior segurança
    const ip = req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
    const email = req.body?.email || 'unknown';
    return `${ip}:${email}`;
  },
  skip: (req) => {
    return process.env.NODE_ENV === 'development';
  },
  handler: (req, res) => {
    const monitoringService = require('../services/monitoring.service');

    monitoringService.captureSecurityEvent('excessive_password_recovery_attempts', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      email: req.body?.email,
      timestamp: new Date().toISOString()
    });

    res.status(429).json({
      success: false,
      message: 'Muitas tentativas de recuperação de senha. Tente novamente em 1 hora.',
      retryAfter: 60 * 60
    });
  }
});

/**
 * Rate limiting para endpoints de registro/cadastro
 */
const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: process.env.NODE_ENV === 'production' ? 3 : 10, // PRODUÇÃO: 3 registros/hora, DEV: 10
  message: {
    success: false,
    message: 'Muitas tentativas de registro. Tente novamente em 1 hora.',
    retryAfter: 60 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
  },
  skip: (req) => {
    return process.env.NODE_ENV === 'development';
  }
});

/**
 * Rate limiting para operações de backup (CRÍTICO)
 */
const backupLimiter = rateLimit({
  windowMs: 30 * 60 * 1000, // 30 minutos
  max: process.env.NODE_ENV === 'production' ? 2 : 10, // PRODUÇÃO: 2 backups/30min, DEV: 10
  message: {
    success: false,
    message: 'Muitas operações de backup. Tente novamente em 30 minutos.',
    retryAfter: 30 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Para operações de backup, usar ID do usuário se autenticado
    if (req.user && req.user.id) {
      return `backup:user:${req.user.id}`;
    }
    return `backup:ip:${req.ip || req.connection.remoteAddress}`;
  },
  skip: (req) => {
    return process.env.NODE_ENV === 'development';
  }
});

/**
 * Rate limiting mais generoso para uso geral - SOLUÇÃO TEMPORÁRIA
 * Aplicar limites muito mais altos para evitar bloqueios durante uso normal
 */
const relaxedApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: process.env.NODE_ENV === 'production' ? 1000 : 2000, // PRODUÇÃO: 1000 req, DEV: 2000 (muito mais generoso)
  message: {
    success: false,
    message: 'Muitas requisições. Tente novamente em 15 minutos.',
    retryAfter: 15 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Usar IP como chave principal
    return req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
  },
  skip: (req) => {
    return process.env.NODE_ENV === 'development';
  },
  // Handler customizado para logging
  handler: (req, res) => {
    console.warn(`🚨 Rate limit geral atingido para IP: ${req.ip}, URL: ${req.url}`);

    res.status(429).json({
      success: false,
      message: 'Muitas requisições. Tente novamente em 15 minutos.',
      retryAfter: 15 * 60,
      remainingTime: '15 minutos'
    });
  }
});

module.exports = {
  loginLimiter,
  apiLimiter,
  relaxedApiLimiter,
  criticalLimiter,
  uploadLimiter,
  reportLimiter,
  userTypeLimiter,
  createUserBasedLimiter,
  suspiciousActivityDetector,
  passwordRecoveryLimiter,
  registrationLimiter,
  backupLimiter
};
