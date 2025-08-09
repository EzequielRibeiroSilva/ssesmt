const express = require('express');
const router = express.Router();
const planningController = require('../controllers/planning.controller');
const { authenticate } = require('../middleware/auth');
const { apiLimiter } = require('../middleware/rateLimiting');

/**
 * @route GET /api/planning/replacements
 * @desc Buscar planejamento de reposições por período
 * @access Private
 */
router.get('/replacements', authenticate, planningController.getReplacementPlanning);

/**
 * @route GET /api/planning/replacements/generate-pdf
 * @desc Gerar PDF do planejamento de reposições
 * @access Private
 */
router.get(
  '/replacements/generate-pdf',
  authenticate,
  apiLimiter,
  planningController.generatePlanningPDF
);

module.exports = router;
