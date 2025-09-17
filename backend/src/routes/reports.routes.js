const express = require('express');
const router = express.Router();
const reportsController = require('../controllers/reports.controller');
const { authenticateToken } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiting');

// Aplicar middleware de autenticação a todas as rotas
router.use(authenticateToken);

/**
 * @route GET /api/reports/compliance
 * @desc Gerar relatório de conformidade em PDF
 * @access Private
 */
router.get(
  '/compliance',
  apiLimiter,
  reportsController.generateComplianceReport
);

/**
 * @route GET /api/reports/expirations
 * @desc Exportar lista de vencimentos em Excel
 * @access Private
 */
router.get(
  '/expirations',
  apiLimiter,
  reportsController.exportExpirationsList
);

module.exports = router;
