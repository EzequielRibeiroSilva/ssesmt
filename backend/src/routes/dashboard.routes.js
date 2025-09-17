const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');
const { authenticateToken } = require('../middleware/auth');

// Aplicar middleware de autenticação a todas as rotas
router.use(authenticateToken);

// Rotas da dashboard
router.get('/overview', dashboardController.getOverviewStats);
router.get('/compliance-stats', dashboardController.getComplianceStats);
router.get('/trends', dashboardController.getTrendData);
router.get('/sector-analysis', dashboardController.getSectorAnalysis);
router.get('/epi-ranking', dashboardController.getEpiRanking);
router.get('/employee-events', dashboardController.getRecentEmployeeEvents);
router.get('/critical-alerts', dashboardController.getCriticalAlerts);
router.get('/upcoming-expirations', dashboardController.getUpcomingExpirations);
router.get('/kpis', dashboardController.getKPIs);

// Rotas para páginas especializadas de analytics
router.get('/sectors-analysis', dashboardController.getSectorsAnalysis);
router.get('/confirmations-analytics', dashboardController.getConfirmationsAnalytics);
router.get('/employees-analytics', dashboardController.getEmployeesAnalytics);
router.get('/trends-insights', dashboardController.getTrendsInsights);
router.get('/reports-data', dashboardController.getReportsData);
router.get('/advanced-config', dashboardController.getAdvancedConfig);

// Novo endpoint consolidado para dashboard redesenhado
router.get('/consolidated', dashboardController.getConsolidatedDashboard);

module.exports = router;
