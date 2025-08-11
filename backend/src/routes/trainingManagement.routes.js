const express = require('express');
const router = express.Router();
const trainingManagementController = require('../controllers/trainingManagement.controller');
const { authenticate } = require('../middleware/auth');
const { apiLimiter, criticalLimiter } = require('../middleware/rateLimiting');

/**
 * @route GET /api/training-management/stats/:unitId
 * @desc Obter estatísticas de treinamentos por unidade
 * @access Private (Common/Admin/Master)
 */
router.get('/stats/:unitId',
  authenticate,
  apiLimiter,
  trainingManagementController.getTrainingStats
);

/**
 * @route GET /api/training-management/employees/:unitId
 * @desc Obter colaboradores com seus treinamentos
 * @access Private (Common/Admin/Master)
 */
router.get('/employees/:unitId',
  authenticate,
  apiLimiter,
  trainingManagementController.getEmployeesWithTrainings
);

/**
 * @route GET /api/training-management/training-types/:unitId
 * @desc Obter tipos de treinamento existentes
 * @access Private (Common/Admin/Master)
 */
router.get('/training-types/:unitId',
  authenticate,
  apiLimiter,
  trainingManagementController.getExistingTrainingTypes
);

module.exports = router;
