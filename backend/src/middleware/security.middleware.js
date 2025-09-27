const helmet = require('helmet');

/**
 * Middleware de segurança avançado com CSP rigoroso
 */

const createSecurityMiddleware = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const frontendUrl = process.env.CORS_ORIGIN || 'http://localhost:5173';

  return helmet({
    // Content Security Policy simplificado para evitar erros
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", ...(isProduction ? [] : ["'unsafe-inline'"])],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'"],
        fontSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'self'", "blob:"] // ✅ CORREÇÃO CSP: Permitir iframes do mesmo domínio e blob URLs para PDFs
      },
      reportOnly: false
    },

    // Cross Origin Embedder Policy
    crossOriginEmbedderPolicy: false, // Desabilitado para compatibilidade

    // Cross Origin Opener Policy
    crossOriginOpenerPolicy: { policy: "same-origin" },

    // Cross Origin Resource Policy
    crossOriginResourcePolicy: { policy: "cross-origin" },

    // DNS Prefetch Control
    dnsPrefetchControl: { allow: false },

    // Expect Certificate Transparency
    expectCt: isProduction ? {
      maxAge: 86400,
      enforce: true
    } : false,

    // Feature Policy / Permissions Policy
    permissionsPolicy: {
      camera: [],
      microphone: [],
      geolocation: ["'self'"], // Permitir geolocalização para o próprio domínio
      payment: [],
      usb: [],
      magnetometer: [],
      gyroscope: [],
      accelerometer: [],
      ambient_light_sensor: [],
      autoplay: [],
      encrypted_media: [],
      fullscreen: ["'self'"],
      picture_in_picture: [],
      sync_xhr: []
    },

    // Frame Options - ✅ CORREÇÃO: Permitir iframes do mesmo domínio
    frameguard: { action: 'sameorigin' },

    // Hide Powered By
    hidePoweredBy: true,

    // HSTS (HTTP Strict Transport Security) - Ativado também em desenvolvimento para testes
    hsts: {
      maxAge: 31536000, // 1 ano
      includeSubDomains: true,
      preload: true
    },

    // IE No Open
    ieNoOpen: true,

    // No Sniff
    noSniff: true,

    // Origin Agent Cluster
    originAgentCluster: true,

    // Referrer Policy
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },

    // X-XSS-Protection
    xssFilter: true
  });
};

/**
 * Middleware adicional para headers customizados
 */
const additionalSecurityHeaders = (req, res, next) => {
  // Remover headers que podem vazar informações
  res.removeHeader('X-Powered-By');
  res.removeHeader('Server');

  // Headers de segurança adicionais
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Download-Options', 'noopen');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN'); // ✅ CORREÇÃO: Permitir iframes do mesmo domínio
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Cache control para recursos sensíveis
  if (req.path.includes('/api/')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
  }

  // Headers específicos para uploads
  if (req.path.includes('/uploads/')) {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', 'inline');
  }

  next();
};

/**
 * Middleware para reportar violações de CSP
 */
const cspReportHandler = (req, res, next) => {
  if (req.path === '/api/csp-report' && req.method === 'POST') {
    const logger = require('../utils/logger');
    
    logger.security('CSP Violation Report', {
      report: req.body,
      userAgent: req.get('User-Agent'),
      ip: req.ip,
      timestamp: new Date().toISOString()
    });

    return res.status(204).end();
  }
  
  next();
};

module.exports = {
  createSecurityMiddleware,
  additionalSecurityHeaders,
  cspReportHandler
};
