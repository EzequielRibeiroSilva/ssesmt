const express = require('express');
const router = express.Router();
const trainingAlertController = require('../controllers/trainingAlert.controller');
const { authenticate } = require('../middleware/auth');
const { apiLimiter, criticalLimiter } = require('../middleware/rateLimiting');
const { sanitizeInput } = require('../middleware/validation');
const { auditMiddleware } = require('../middleware/auditMiddleware');
const trainingValidation = require('../middleware/trainingValidation');

/**
 * @route GET /api/training-alerts
 * @desc Obter todos os alertas de treinamento da empresa
 * @access Private (Common/Admin/Master)
 */
router.get('/',
  authenticate,
  apiLimiter,
  trainingValidation.query,
  trainingAlertController.getAllTrainingAlerts
);

/**
 * @route GET /api/training-alerts/pending
 * @desc Obter alertas pendentes (para sidebar e dashboard)
 * @access Private (Common/Admin/Master)
 */
router.get('/pending',
  authenticate,
  apiLimiter,
  trainingValidation.query,
  trainingAlertController.getPendingTrainingAlerts
);

/**
 * @route GET /api/training-alerts/critical
 * @desc Obter alertas críticos para dashboard
 * @access Private (Common/Admin/Master)
 */
router.get('/critical',
  authenticate,
  apiLimiter,
  trainingValidation.query,
  trainingAlertController.getCriticalTrainingAlerts
);

/**
 * @route GET /api/training-alerts/stats
 * @desc Obter estatísticas de alertas de treinamento
 * @access Private (Common/Admin/Master)
 */
router.get('/stats',
  authenticate,
  apiLimiter,
  trainingAlertController.getTrainingAlertStats
);

/**
 * @route PUT /api/training-alerts/:id/resolve
 * @desc Resolver alerta de treinamento
 * @access Private (Admin/Master)
 */
router.put('/:id/resolve',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  trainingValidation.id,
  auditMiddleware('TRAINING_ALERT_RESOLVE', 'TRAINING_ALERT'),
  trainingAlertController.resolveTrainingAlert
);

/**
 * @route POST /api/training-alerts/generate
 * @desc Gerar alertas automaticamente
 * @access Private (Admin/Master)
 */
router.post('/generate',
  authenticate,
  criticalLimiter,
  auditMiddleware('TRAINING_ALERTS_GENERATE', 'TRAINING_ALERT'),
  trainingAlertController.generateTrainingAlerts
);

module.exports = router;
