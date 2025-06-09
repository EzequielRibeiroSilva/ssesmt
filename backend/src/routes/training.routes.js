const express = require('express');
const router = express.Router();
const trainingController = require('../controllers/training.controller');
const { authenticate } = require('../middleware/auth');
const { apiLimiter, criticalLimiter } = require('../middleware/rateLimiting');

/**
 * @route GET /api/trainings
 * @desc Obter todos os treinamentos da empresa
 * @access Private (Common/Admin/Master)
 */
router.get('/',
  authenticate,
  apiLimiter,
  trainingController.getAllTrainings
);

/**
 * @route GET /api/trainings/:id
 * @desc Obter treinamento por ID
 * @access Private (Common/Admin/Master)
 */
router.get('/:id',
  authenticate,
  apiLimiter,
  trainingController.getTrainingById
);

/**
 * @route POST /api/trainings
 * @desc Criar novo treinamento
 * @access Private (Admin/Master)
 */
router.post('/',
  authenticate,
  criticalLimiter,
  trainingController.createTraining
);

/**
 * @route PUT /api/trainings/:id
 * @desc Atualizar treinamento
 * @access Private (Admin/Master)
 */
router.put('/:id',
  authenticate,
  criticalLimiter,
  trainingController.updateTraining
);

/**
 * @route DELETE /api/trainings/:id
 * @desc Desativar treinamento
 * @access Private (Admin/Master)
 */
router.delete('/:id',
  authenticate,
  criticalLimiter,
  trainingController.deleteTraining
);

module.exports = router;
