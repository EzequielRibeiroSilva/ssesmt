const express = require('express');
const { body } = require('express-validator');
const userSettingsController = require('../controllers/userSettings.controller');
const { authenticateToken } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { sanitizeInput } = require('../middleware/validation');
const { apiLimiter } = require('../middleware/rateLimiting');

const router = express.Router();

// Middleware de validação para configurações
const settingsValidation = {
  updateSettings: [
    body('analyticsSettings')
      .optional()
      .isObject()
      .withMessage('Configurações de analytics devem ser um objeto'),
    body('dashboardSettings')
      .optional()
      .isObject()
      .withMessage('Configurações de dashboard devem ser um objeto'),
    body('notificationSettings')
      .optional()
      .isObject()
      .withMessage('Configurações de notificação devem ser um objeto'),
    body('uiSettings')
      .optional()
      .isObject()
      .withMessage('Configurações de UI devem ser um objeto'),
    body('privacySettings')
      .optional()
      .isObject()
      .withMessage('Configurações de privacidade devem ser um objeto')
  ],

  analyticsSettings: [
    body('autoRefresh')
      .optional()
      .isBoolean()
      .withMessage('autoRefresh deve ser um boolean'),
    body('realTime')
      .optional()
      .isBoolean()
      .withMessage('realTime deve ser um boolean'),
    body('notifications')
      .optional()
      .isBoolean()
      .withMessage('notifications deve ser um boolean'),
    body('exportFormat')
      .optional()
      .isIn(['pdf', 'excel', 'csv'])
      .withMessage('exportFormat deve ser pdf, excel ou csv'),
    body('reportFrequency')
      .optional()
      .isIn(['daily', 'weekly', 'monthly', 'quarterly'])
      .withMessage('reportFrequency deve ser daily, weekly, monthly ou quarterly'),
    body('autoReports')
      .optional()
      .isBoolean()
      .withMessage('autoReports deve ser um boolean'),
    body('cacheDuration')
      .optional()
      .isIn(['1', '5', '15', '30'])
      .withMessage('cacheDuration deve ser 1, 5, 15 ou 30'),
    body('dataRetention')
      .optional()
      .isIn(['30', '60', '90', '180', '365'])
      .withMessage('dataRetention deve ser 30, 60, 90, 180 ou 365')
  ]
};

// ==========================================
// ROTAS DE CONFIGURAÇÕES DE USUÁRIO
// ==========================================

/**
 * Obter configurações do usuário
 * GET /api/user-settings
 */
router.get(
  '/',
  authenticateToken,
  apiLimiter,
  sanitizeInput,
  userSettingsController.getUserSettings
);

/**
 * Atualizar configurações do usuário
 * PUT /api/user-settings
 */
router.put(
  '/',
  authenticateToken,
  apiLimiter,
  sanitizeInput,
  settingsValidation.updateSettings,
  validate,
  userSettingsController.updateUserSettings
);

/**
 * Atualizar configurações específicas de analytics
 * PUT /api/user-settings/analytics
 */
router.put(
  '/analytics',
  authenticateToken,
  apiLimiter,
  sanitizeInput,
  settingsValidation.analyticsSettings,
  validate,
  userSettingsController.updateAnalyticsSettings
);

/**
 * Resetar configurações para padrão
 * POST /api/user-settings/reset
 */
router.post(
  '/reset',
  authenticateToken,
  apiLimiter,
  sanitizeInput,
  userSettingsController.resetUserSettings
);

/**
 * Exportar configurações do usuário
 * GET /api/user-settings/export
 */
router.get(
  '/export',
  authenticateToken,
  apiLimiter,
  sanitizeInput,
  userSettingsController.exportUserSettings
);

module.exports = router;
