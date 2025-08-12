const express = require('express');
const router = express.Router();
const trainingRenewalController = require('../controllers/trainingRenewal.controller');
const { authenticate } = require('../middleware/auth');
const { apiLimiter, criticalLimiter } = require('../middleware/rateLimiting');
const { sanitizeInput } = require('../middleware/validation');
const { auditMiddleware } = require('../middleware/auditMiddleware');
const { uploadCertificate, handleCertificateUploadError } = require('../middleware/certificateUpload');
const {
  validateGetRenewableTrainings,
  validateRegisterRenewal,
  validateGetTrainingTimeline
} = require('../middleware/trainingRenewalValidation');

/**
 * @route GET /api/training-renewals/renewable/:employeeId
 * @desc Buscar treinamentos renováveis para um colaborador
 * @access Private (Common/Admin/Master)
 */
router.get('/renewable/:employeeId',
  authenticate,
  apiLimiter,
  sanitizeInput,
  validateGetRenewableTrainings,
  trainingRenewalController.getRenewableTrainings
);

/**
 * @route POST /api/training-renewals/register-renewal
 * @desc Registrar renovação de treinamento
 * @access Private (Common/Admin/Master)
 */
router.post('/register-renewal',
  authenticate,
  criticalLimiter,
  uploadCertificate,
  handleCertificateUploadError,
  sanitizeInput,
  validateRegisterRenewal,
  auditMiddleware('TRAINING_RENEWAL_REGISTER', 'TRAINING_DELIVERY'),
  trainingRenewalController.registerRenewal
);

/**
 * @route GET /api/training-renewals/timeline/:employeeId/:trainingType
 * @desc Obter timeline de renovações de um treinamento
 * @access Private (Common/Admin/Master)
 */
router.get('/timeline/:employeeId/:trainingType',
  authenticate,
  apiLimiter,
  sanitizeInput,
  validateGetTrainingTimeline,
  trainingRenewalController.getTrainingTimeline
);

module.exports = router;
