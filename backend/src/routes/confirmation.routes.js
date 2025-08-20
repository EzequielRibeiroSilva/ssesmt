const express = require('express');
const confirmationController = require('../controllers/confirmation.controller');
const { authenticate } = require('../middleware/auth');
const { body, param, query } = require('express-validator');
const { sanitizeInput } = require('../middleware/validation');
const { apiLimiter, criticalLimiter } = require('../middleware/rateLimiting');

const router = express.Router();

// Middleware de validação para confirmações
const confirmationValidation = {
  validateToken: [
    param('token')
      .isLength({ min: 32, max: 64 })
      .withMessage('Token deve ter entre 32 e 64 caracteres')
      .matches(/^[a-f0-9]+$/)
      .withMessage('Token deve conter apenas caracteres hexadecimais')
  ],
  
  processConfirmation: [
    param('token')
      .isLength({ min: 32, max: 64 })
      .withMessage('Token deve ter entre 32 e 64 caracteres')
      .matches(/^[a-f0-9]+$/)
      .withMessage('Token deve conter apenas caracteres hexadecimais'),
    body('cpf')
      .notEmpty()
      .withMessage('Matrícula é obrigatória')
      .isLength({ min: 1, max: 50 })
      .withMessage('Matrícula deve ter entre 1 e 50 caracteres')
      .trim()
  ],
  
  createEpiConfirmation: [
    body('employeeId')
      .isUUID()
      .withMessage('employeeId deve ser um UUID válido'),
    body('documentId')
      .isUUID()
      .withMessage('documentId deve ser um UUID válido'),
    body('whatsappNumber')
      .notEmpty()
      .withMessage('whatsappNumber é obrigatório')
      .isLength({ min: 10, max: 20 })
      .withMessage('whatsappNumber deve ter entre 10 e 20 caracteres')
      .matches(/^\+?[1-9]\d{1,14}$/)
      .withMessage('whatsappNumber deve ter formato válido'),
    body('expirationDays')
      .optional()
      .isInt({ min: 1, max: 30 })
      .withMessage('expirationDays deve ser entre 1 e 30 dias'),
    body('unitId')
      .optional()
      .isUUID()
      .withMessage('unitId deve ser um UUID válido')
  ],
  
  createTrainingConfirmation: [
    body('employeeId')
      .isUUID()
      .withMessage('employeeId deve ser um UUID válido'),
    body('documentId')
      .isUUID()
      .withMessage('documentId deve ser um UUID válido'),
    body('whatsappNumber')
      .notEmpty()
      .withMessage('whatsappNumber é obrigatório')
      .isLength({ min: 10, max: 20 })
      .withMessage('whatsappNumber deve ter entre 10 e 20 caracteres')
      .matches(/^\+?[1-9]\d{1,14}$/)
      .withMessage('whatsappNumber deve ter formato válido'),
    body('expirationDays')
      .optional()
      .isInt({ min: 1, max: 30 })
      .withMessage('expirationDays deve ser entre 1 e 30 dias'),
    body('unitId')
      .optional()
      .isUUID()
      .withMessage('unitId deve ser um UUID válido')
  ],

  createFichaConfirmation: [
    body('employeeId')
      .isUUID()
      .withMessage('employeeId deve ser um UUID válido'),
    body('email')
      .isEmail()
      .withMessage('Email deve ter formato válido')
      .normalizeEmail(),
    body('expirationDays')
      .optional()
      .isInt({ min: 1, max: 30 })
      .withMessage('expirationDays deve ser entre 1 e 30 dias'),
    body('unitId')
      .optional()
      .isUUID()
      .withMessage('unitId deve ser um UUID válido')
  ],

  resendConfirmation: [
    param('id')
      .isUUID()
      .withMessage('ID deve ser um UUID válido')
  ],

  getFichaConfirmationByEmployee: [
    param('employeeId')
      .isUUID()
      .withMessage('employeeId deve ser um UUID válido')
  ],
  
  getPendingConfirmations: [
    query('unitId')
      .optional()
      .isUUID()
      .withMessage('unitId deve ser um UUID válido')
  ],

  getConfirmations: [
    query('unitId')
      .optional()
      .isUUID()
      .withMessage('unitId deve ser um UUID válido'),
    query('type')
      .optional()
      .isIn(['EPI', 'TRAINING', 'ALERT', 'AUDIT'])
      .withMessage('Tipo deve ser: EPI, TRAINING, ALERT ou AUDIT'),
    query('status')
      .optional()
      .isIn(['pending', 'confirmed', 'expired', 'failed'])
      .withMessage('Status deve ser: pending, confirmed, expired ou failed'),
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Página deve ser um número inteiro positivo'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limite deve ser entre 1 e 100')
  ]
};

// Middleware para tratar erros de validação
const handleValidationErrors = (req, res, next) => {
  const { validationResult } = require('express-validator');
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    console.log('❌ [CONFIRMATION VALIDATION] Erro de validação:', {
      url: req.url,
      method: req.method,
      body: req.body,
      errors: errors.array()
    });

    return res.status(400).json({
      success: false,
      message: 'Dados inválidos',
      errors: errors.array()
    });
  }

  next();
};

// ==========================================
// ROTAS PÚBLICAS (sem autenticação)
// ==========================================

/**
 * Validar token de confirmação
 * GET /api/confirmations/validate/:token
 */
router.get(
  '/validate/:token',
  apiLimiter,
  sanitizeInput,
  confirmationValidation.validateToken,
  handleValidationErrors,
  confirmationController.validateToken
);

/**
 * Processar confirmação
 * POST /api/confirmations/confirm/:token
 */
router.post(
  '/confirm/:token',
  criticalLimiter, // Rate limiting mais restritivo para confirmações
  sanitizeInput,
  confirmationValidation.processConfirmation,
  handleValidationErrors,
  confirmationController.processConfirmation
);

// ==========================================
// ROTAS PRIVADAS (com autenticação)
// ==========================================

/**
 * Criar confirmação de EPI
 * POST /api/confirmations/epi
 */
router.post(
  '/epi',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  confirmationValidation.createEpiConfirmation,
  handleValidationErrors,
  confirmationController.createEpiConfirmation
);

/**
 * Criar confirmação de treinamento
 * POST /api/confirmations/training
 */
router.post(
  '/training',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  confirmationValidation.createTrainingConfirmation,
  handleValidationErrors,
  confirmationController.createTrainingConfirmation
);

/**
 * Criar confirmação de ficha de EPI
 * POST /api/confirmations/ficha
 */
router.post(
  '/ficha',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  confirmationValidation.createFichaConfirmation,
  handleValidationErrors,
  confirmationController.createFichaConfirmation
);

/**
 * Listar confirmações com filtros
 * GET /api/confirmations
 */
router.get(
  '/',
  authenticate,
  apiLimiter,
  sanitizeInput,
  confirmationValidation.getConfirmations,
  handleValidationErrors,
  confirmationController.getConfirmations
);

/**
 * Listar confirmações pendentes
 * GET /api/confirmations/pending
 */
router.get(
  '/pending',
  authenticate,
  apiLimiter,
  sanitizeInput,
  confirmationValidation.getPendingConfirmations,
  handleValidationErrors,
  confirmationController.getPendingConfirmations
);

/**
 * Reenviar confirmação
 * POST /api/confirmations/:id/resend
 */
router.post(
  '/:id/resend',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  confirmationValidation.resendConfirmation,
  handleValidationErrors,
  confirmationController.resendConfirmation
);

/**
 * Obter estatísticas de confirmações
 * GET /api/confirmations/stats
 */
router.get(
  '/stats',
  authenticate,
  apiLimiter,
  sanitizeInput,
  confirmationValidation.getPendingConfirmations, // Reutilizar validação de unitId
  handleValidationErrors,
  confirmationController.getConfirmationStats
);

/**
 * Limpar confirmações expiradas (apenas admin)
 * POST /api/confirmations/cleanup
 */
router.post(
  '/cleanup',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  confirmationController.cleanupExpired
);

/**
 * Buscar confirmação de ficha por employeeId
 * GET /api/confirmations/ficha/employee/:employeeId
 */
router.get(
  '/ficha/employee/:employeeId',
  authenticate,
  apiLimiter,
  sanitizeInput,
  confirmationValidation.getFichaConfirmationByEmployee,
  handleValidationErrors,
  confirmationController.getFichaConfirmationByEmployee
);

/**
 * Buscar confirmação por código de verificação
 * GET /api/confirmations/search/:code
 */
router.get(
  '/search/:code',
  authenticate,
  apiLimiter,
  sanitizeInput,
  confirmationController.searchByCode
);

/**
 * Download do card de confirmação
 * GET /api/confirmations/download-card/:code
 */
router.get(
  '/download-card/:code',
  authenticate,
  apiLimiter,
  sanitizeInput,
  confirmationController.downloadConfirmationCard
);

/**
 * Processar geocodificação em lote (apenas admin)
 * POST /api/confirmations/geocoding/batch
 */
router.post(
  '/geocoding/batch',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  confirmationController.processGeocodingBatch
);

// ==========================================
// MIDDLEWARE DE TRATAMENTO DE ERROS
// ==========================================

// Middleware para capturar erros não tratados nas rotas de confirmação
router.use((error, req, res, next) => {
  console.error('❌ Erro nas rotas de confirmação:', error);
  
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
  
  // Erros de constraint do banco
  if (error.name === 'SequelizeUniqueConstraintError') {
    return res.status(409).json({
      success: false,
      message: 'Conflito de dados',
      error: 'Registro já existe'
    });
  }
  
  // Erros de foreign key
  if (error.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json({
      success: false,
      message: 'Referência inválida',
      error: 'Dados relacionados não encontrados'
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
