const rateLimit = require('express-rate-limit');

// Rate limiter para login - mais restritivo
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // máximo 5 tentativas de login por IP
  message: {
    success: false,
    message: 'Muitas tentativas de login. Tente novamente em 15 minutos.',
    retryAfter: 15 * 60 // segundos
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // não contar requisições bem-sucedidas
});

// Rate limiter geral para API
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minuto
  max: 100, // máximo 100 requisições por minuto por IP
  message: {
    success: false,
    message: 'Muitas requisições. Tente novamente em 1 minuto.',
    retryAfter: 60 // segundos
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter para operações críticas (backup, delete, etc.)
const criticalLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 10, // máximo 10 operações críticas por hora
  message: {
    success: false,
    message: 'Limite de operações críticas atingido. Tente novamente em 1 hora.',
    retryAfter: 60 * 60 // segundos
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = {
  loginLimiter,
  apiLimiter,
  criticalLimiter
};
