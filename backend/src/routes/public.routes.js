const express = require('express');
const router = express.Router();
const publicController = require('../controllers/public.controller');
const { apiLimiter } = require('../middleware/rateLimiting');

// Middleware CORS específico para rotas públicas
const publicCors = (req, res, next) => {
  const origin = req.headers.origin;
  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    'http://localhost:3000'
  ];

  if (!origin || allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin || '*');
  }

  res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.header('Access-Control-Max-Age', '86400'); // 24 horas

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  next();
};

/**
 * @route GET /api/public/validate/:codigo
 * @desc Validar documento por código público (sem autenticação)
 * @access Public
 */
router.get('/validate/:codigo',
  publicCors, // CORS específico para rotas públicas
  apiLimiter, // Rate limiting para evitar abuso
  publicController.validateDocument
);

/**
 * @route GET /api/public/health
 * @desc Health check público
 * @access Public
 */
router.get('/health',
  publicCors, // CORS específico para rotas públicas
  (req, res) => {
    res.json({
      success: true,
      message: 'API pública funcionando',
      timestamp: new Date().toISOString()
    });
  }
);

module.exports = router;
