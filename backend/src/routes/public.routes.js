const express = require('express');
const router = express.Router();
const publicController = require('../controllers/public.controller');
const { apiLimiter } = require('../middleware/rateLimiting');

/**
 * @route GET /api/public/validate/:codigo
 * @desc Validar documento por código público (sem autenticação)
 * @access Public
 */
router.get('/validate/:codigo', 
  apiLimiter, // Rate limiting para evitar abuso
  publicController.validateDocument
);

/**
 * @route GET /api/public/health
 * @desc Health check público
 * @access Public
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'API pública funcionando',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
