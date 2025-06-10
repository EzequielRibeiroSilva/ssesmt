const express = require('express');
const emailController = require('../controllers/email.controller');
const { authenticate } = require('../middleware/auth');
const { body } = require('express-validator');
const { sanitizeInput } = require('../middleware/validation');
const { apiLimiter, criticalLimiter } = require('../middleware/rateLimiting');

const router = express.Router();

// Middleware de validação para configurações de email
const emailValidation = {
  updateConfig: [
    body('service')
      .isIn(['gmail', 'ses', 'custom'])
      .withMessage('Serviço deve ser gmail, ses ou custom'),
    body('host')
      .notEmpty()
      .withMessage('Host é obrigatório')
      .isLength({ max: 255 })
      .withMessage('Host deve ter no máximo 255 caracteres'),
    body('port')
      .isInt({ min: 1, max: 65535 })
      .withMessage('Porta deve ser um número entre 1 e 65535'),
    body('user')
      .isEmail()
      .withMessage('Email deve ter formato válido')
      .normalizeEmail(),
    body('password')
      .notEmpty()
      .withMessage('Senha é obrigatória')
      .isLength({ min: 1, max: 255 })
      .withMessage('Senha deve ter entre 1 e 255 caracteres'),
    body('secure')
      .optional()
      .isBoolean()
      .withMessage('Secure deve ser um valor booleano')
  ],
  
  testConfig: [
    body('email')
      .isEmail()
      .withMessage('Email deve ter formato válido')
      .normalizeEmail()
  ]
};

// Middleware para tratar erros de validação
const handleValidationErrors = (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Dados inválidos',
      errors: errors.array()
    });
  }
  
  next();
};

// ==========================================
// ROTAS DE CONFIGURAÇÃO DE EMAIL
// ==========================================

/**
 * Obter configuração atual de email
 * GET /api/email/config
 */
router.get(
  '/config',
  authenticate,
  apiLimiter,
  sanitizeInput,
  emailController.getEmailConfig
);

/**
 * Atualizar configurações de email
 * POST /api/email/config
 */
router.post(
  '/config',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  emailValidation.updateConfig,
  handleValidationErrors,
  emailController.updateEmailConfig
);

/**
 * Testar configurações de email
 * POST /api/email/test
 */
router.post(
  '/test',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  emailValidation.testConfig,
  handleValidationErrors,
  emailController.testEmailConfig
);

/**
 * Obter estatísticas de email
 * GET /api/email/stats
 */
router.get(
  '/stats',
  authenticate,
  apiLimiter,
  sanitizeInput,
  emailController.getEmailStats
);

/**
 * Verificar conectividade SMTP
 * GET /api/email/verify
 */
router.get(
  '/verify',
  authenticate,
  apiLimiter,
  sanitizeInput,
  emailController.verifyConnection
);

// ==========================================
// MIDDLEWARE DE TRATAMENTO DE ERROS
// ==========================================

// Middleware para capturar erros não tratados nas rotas de email
router.use((error, req, res, next) => {
  console.error('❌ Erro nas rotas de email:', error);
  
  // Erros de validação do Sequelize
  if (error.name === 'SequelizeValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Dados inválidos',
      errors: error.errors.map(err => ({
        field: err.path,
        message: err.message
      }))
    });
  }
  
  // Erros de conexão SMTP
  if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    return res.status(400).json({
      success: false,
      message: 'Erro de conexão com servidor SMTP',
      error: 'Verifique as configurações de host e porta'
    });
  }
  
  // Erros de autenticação SMTP
  if (error.code === 'EAUTH' || error.responseCode === 535) {
    return res.status(400).json({
      success: false,
      message: 'Erro de autenticação SMTP',
      error: 'Verifique o email e senha/token'
    });
  }
  
  // Erro genérico
  return res.status(500).json({
    success: false,
    message: 'Erro interno do servidor',
    error: process.env.NODE_ENV === 'development' ? error.message : 'Erro interno'
  });
});

module.exports = router;
