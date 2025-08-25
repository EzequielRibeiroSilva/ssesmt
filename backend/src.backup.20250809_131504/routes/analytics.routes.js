const express = require('express');
const analyticsController = require('../controllers/analytics.controller');
const { authenticateToken } = require('../middleware/auth');
const { query } = require('express-validator');
const { sanitizeInput } = require('../middleware/validation');
const { apiLimiter, reportLimiter } = require('../middleware/rateLimiting');

const router = express.Router();

// Middleware de validação
const analyticsValidation = {
  periodQuery: [
    query('period')
      .optional()
      .isInt({ min: 1, max: 365 })
      .withMessage('Período deve ser entre 1 e 365 dias'),
    query('unitId')
      .optional()
      .isUUID()
      .withMessage('ID da unidade deve ser um UUID válido')
  ],
  
  topEmployees: [
    query('period')
      .optional()
      .isInt({ min: 1, max: 365 })
      .withMessage('Período deve ser entre 1 e 365 dias'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage('Limite deve ser entre 1 e 50'),
    query('unitId')
      .optional()
      .isUUID()
      .withMessage('ID da unidade deve ser um UUID válido')
  ],
  
  detailedReport: [
    query('period')
      .optional()
      .isInt({ min: 1, max: 365 })
      .withMessage('Período deve ser entre 1 e 365 dias'),
    query('includeEmployeeDetails')
      .optional()
      .isBoolean()
      .withMessage('includeEmployeeDetails deve ser um valor booleano'),
    query('includeSystemMetrics')
      .optional()
      .isBoolean()
      .withMessage('includeSystemMetrics deve ser um valor booleano'),
    query('unitId')
      .optional()
      .isUUID()
      .withMessage('ID da unidade deve ser um UUID válido')
  ],
  
  periodComparison: [
    query('currentPeriod')
      .optional()
      .isInt({ min: 1, max: 365 })
      .withMessage('Período atual deve ser entre 1 e 365 dias'),
    query('previousPeriod')
      .optional()
      .isInt({ min: 1, max: 365 })
      .withMessage('Período anterior deve ser entre 1 e 365 dias'),
    query('unitId')
      .optional()
      .isUUID()
      .withMessage('ID da unidade deve ser um UUID válido')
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
// ROTAS DE MÉTRICAS BÁSICAS
// ==========================================

/**
 * Obter métricas gerais de confirmações
 * GET /api/analytics/metrics
 */
router.get('/metrics', authenticateToken, analyticsController.getConfirmationMetrics);

/**
 * Obter tendências de confirmações
 * GET /api/analytics/trends
 */
router.get('/trends', authenticateToken, analyticsController.getConfirmationTrends);

/**
 * Obter análise por tipo de confirmação
 * GET /api/analytics/by-type
 */
router.get('/by-type', authenticateToken, analyticsController.getConfirmationsByType);

/**
 * Obter top funcionários por confirmações
 * GET /api/analytics/top-employees
 */
router.get('/top-employees', authenticateToken, analyticsController.getTopEmployees);

/**
 * Obter métricas de performance do sistema
 * GET /api/analytics/performance
 */
router.get('/performance', authenticateToken, analyticsController.getSystemPerformance);

// ==========================================
// ROTAS DE DASHBOARD E RELATÓRIOS
// ==========================================

/**
 * Obter dashboard consolidado de analytics
 * GET /api/analytics/dashboard
 */
router.get('/dashboard', authenticateToken, analyticsController.getDashboardAnalytics);

/**
 * Obter relatório detalhado para exportação
 * GET /api/analytics/detailed-report
 */
router.get('/detailed-report', authenticateToken, analyticsController.getDetailedReport);

/**
 * Obter comparativo entre períodos
 * GET /api/analytics/period-comparison
 */
router.get('/period-comparison', authenticateToken, analyticsController.getPeriodComparison);

/**
 * Obter insights automáticos
 * GET /api/analytics/insights
 */
router.get('/insights', authenticateToken, analyticsController.getAutomatedInsights);

// ==========================================
// ROTAS DE EXPORTAÇÃO
// ==========================================

/**
 * Exportar relatório em Excel
 * GET /api/analytics/export/excel
 */
router.get('/export/excel', authenticateToken, analyticsController.exportToExcel);

/**
 * Exportar relatório em CSV (compatível com Google Sheets)
 * GET /api/analytics/export/csv
 */
router.get('/export/csv', authenticateToken, analyticsController.exportToCSV);

/**
 * Exportar relatório em PDF
 * GET /api/analytics/export/pdf
 */
router.get('/export/pdf', authenticateToken, analyticsController.exportToPDF);

// ==========================================
// MIDDLEWARE DE TRATAMENTO DE ERROS
// ==========================================

// Middleware para capturar erros não tratados nas rotas de analytics
router.use((error, req, res, next) => {
  console.error('❌ Erro nas rotas de analytics:', error);
  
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
      error: 'Consulta demorou muito para ser concluída'
    });
  }
  
  // Erros de memória (consultas muito grandes)
  if (error.code === 'ENOMEM' || error.message?.includes('out of memory')) {
    return res.status(413).json({
      success: false,
      message: 'Consulta muito grande',
      error: 'Reduza o período ou adicione filtros para limitar os dados'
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
