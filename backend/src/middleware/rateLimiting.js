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
  // Usar IP real considerando proxies
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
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

    // Log para desenvolvimento
    console.warn(`🚨 Rate limit atingido para IP: ${req.ip}, Email: ${req.body?.email}`);

    res.status(429).json({
      success: false,
      message: 'Muitas tentativas de login. Tente novamente em 10 minutos.',
      retryAfter: 10 * 60,
      remainingTime: '10 minutos'
    });
  }
});

/**
 * Rate limiting para APIs gerais - MAIS RIGOROSO para produção
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: process.env.NODE_ENV === 'production' ? 50 : 100, // PRODUÇÃO: 50 req, DEV: 100
  message: {
    success: false,
    message: 'Muitas requisições. Tente novamente em 15 minutos.',
    retryAfter: 15 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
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
    master: { windowMs: 15 * 60 * 1000, max: 1000 }, // Master: 1000 req/15min
    admin: { windowMs: 15 * 60 * 1000, max: 500 },   // Admin: 500 req/15min
    common: { windowMs: 15 * 60 * 1000, max: 200 }   // Common: 200 req/15min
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
    /curl/i,
    /wget/i,
    /python-requests/i
  ];

  // Bots legítimos permitidos
  const legitimateBots = [
    /googlebot/i,
    /bingbot/i,
    /slurp/i,
    /duckduckbot/i
  ];

  const isSuspiciousBot = suspiciousPatterns.some(pattern => pattern.test(userAgent)) &&
                         !legitimateBots.some(pattern => pattern.test(userAgent));

  if (isSuspiciousBot) {
    console.warn(`🚨 Bot suspeito detectado: ${userAgent} - IP: ${ip}`);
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

module.exports = {
  loginLimiter,
  apiLimiter,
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
