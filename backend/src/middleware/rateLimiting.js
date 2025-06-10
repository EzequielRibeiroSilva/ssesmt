const rateLimit = require('express-rate-limit');

/**
 * Rate limiting para login - mais restritivo
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // Máximo 5 tentativas por IP
  message: {
    success: false,
    message: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
    retryAfter: 15 * 60
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Não contar logins bem-sucedidos
  // Usar IP real considerando proxies
  keyGenerator: (req) => {
    return req.ip || req.connection.remoteAddress || req.socket.remoteAddress;
  },
  // Pular rate limiting para IPs locais em desenvolvimento
  skip: (req) => {
    if (process.env.NODE_ENV === 'development') {
      const ip = req.ip || req.connection.remoteAddress;
      return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
    }
    return false;
  }
});

/**
 * Rate limiting para APIs gerais
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // Máximo 100 requests por IP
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
    if (process.env.NODE_ENV === 'development') {
      const ip = req.ip || req.connection.remoteAddress;
      return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
    }
    return false;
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
      const ip = req.ip || req.connection.remoteAddress;
      return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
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
      const ip = req.ip || req.connection.remoteAddress;
      return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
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

module.exports = {
  loginLimiter,
  apiLimiter,
  criticalLimiter,
  uploadLimiter,
  reportLimiter,
  userTypeLimiter,
  createUserBasedLimiter,
  suspiciousActivityDetector
};
