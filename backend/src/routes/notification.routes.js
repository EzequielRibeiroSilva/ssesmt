const express = require('express');
const notificationController = require('../controllers/notification.controller');
const { authenticate } = require('../middleware/auth');
const { body, query } = require('express-validator');
const { sanitizeInput } = require('../middleware/validation');
const { apiLimiter, criticalLimiter } = require('../middleware/rateLimiting');

const router = express.Router();

// Middleware de validação
const notificationValidation = {
  processNotifications: [
    body('type')
      .isIn(['reminders', 'expired', 'system_alerts', 'all'])
      .withMessage('Tipo deve ser: reminders, expired, system_alerts ou all')
  ],
  
  getHistory: [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Página deve ser um número inteiro positivo'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limite deve ser entre 1 e 100'),
    query('type')
      .optional()
      .isIn(['EPI', 'TRAINING', 'ALERT', 'AUDIT'])
      .withMessage('Tipo deve ser: EPI, TRAINING, ALERT ou AUDIT'),
    query('status')
      .optional()
      .isIn(['pending', 'confirmed', 'expired', 'failed'])
      .withMessage('Status deve ser: pending, confirmed, expired ou failed'),
    query('startDate')
      .optional()
      .isISO8601()
      .withMessage('Data de início deve estar no formato ISO8601'),
    query('endDate')
      .optional()
      .isISO8601()
      .withMessage('Data de fim deve estar no formato ISO8601')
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
// ROTAS DE ESTATÍSTICAS E MONITORAMENTO
// ==========================================

/**
 * Obter estatísticas de notificações
 * GET /api/notifications/stats
 */
router.get(
  '/stats',
  authenticate,
  apiLimiter,
  sanitizeInput,
  notificationController.getNotificationStats
);

/**
 * Obter métricas de performance
 * GET /api/notifications/metrics
 */
router.get(
  '/metrics',
  authenticate,
  apiLimiter,
  sanitizeInput,
  notificationController.getPerformanceMetrics
);

/**
 * Obter histórico de notificações
 * GET /api/notifications/history
 */
router.get(
  '/history',
  authenticate,
  apiLimiter,
  sanitizeInput,
  notificationValidation.getHistory,
  handleValidationErrors,
  notificationController.getNotificationHistory
);

// ==========================================
// ROTAS DE GERENCIAMENTO DE JOBS
// ==========================================

/**
 * Obter status do job de notificações
 * GET /api/notifications/job/status
 */
router.get(
  '/job/status',
  authenticate,
  apiLimiter,
  sanitizeInput,
  notificationController.getJobStatus
);

/**
 * Executar job de notificações manualmente
 * POST /api/notifications/job/run
 */
router.post(
  '/job/run',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  notificationController.runNotificationJob
);

/**
 * Resetar estatísticas do job
 * POST /api/notifications/job/reset-stats
 */
router.post(
  '/job/reset-stats',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  notificationController.resetJobStats
);

// ==========================================
// ROTAS DE PROCESSAMENTO DE NOTIFICAÇÕES
// ==========================================

/**
 * Processar notificações específicas
 * POST /api/notifications/process
 */
router.post(
  '/process',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  notificationValidation.processNotifications,
  handleValidationErrors,
  notificationController.processNotifications
);

// ==========================================
// ROTAS DE CONFIGURAÇÃO
// ==========================================

/**
 * Obter configurações de notificação
 * GET /api/notifications/settings
 */
router.get(
  '/settings',
  authenticate,
  apiLimiter,
  sanitizeInput,
  notificationController.getNotificationSettings
);

// ==========================================
// MIDDLEWARE DE TRATAMENTO DE ERROS
// ==========================================

// Middleware para capturar erros não tratados nas rotas de notificação
router.use((error, req, res, next) => {
  console.error('❌ Erro nas rotas de notificação:', error);
  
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
  
  // Erros de conexão com banco de dados
  if (error.name === 'SequelizeConnectionError') {
    return res.status(503).json({
      success: false,
      message: 'Erro de conexão com banco de dados',
      error: 'Serviço temporariamente indisponível'
    });
  }
  
  // Erros de timeout
  if (error.code === 'ETIMEDOUT' || error.name === 'SequelizeTimeoutError') {
    return res.status(408).json({
      success: false,
      message: 'Timeout na operação',
      error: 'Operação demorou muito para ser concluída'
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
