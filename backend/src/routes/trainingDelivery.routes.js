const express = require('express');
const router = express.Router();
const trainingDeliveryController = require('../controllers/trainingDelivery.controller');
const { authenticate } = require('../middleware/auth');
const { apiLimiter, criticalLimiter } = require('../middleware/rateLimiting');
const { sanitizeInput } = require('../middleware/validation');
const { auditMiddleware } = require('../middleware/auditMiddleware');
const trainingValidation = require('../middleware/trainingValidation');
const { uploadCertificate, handleCertificateUploadError } = require('../middleware/certificateUpload');

/**
 * @route GET /api/training-deliveries
 * @desc Obter todas as realizações de treinamento da empresa
 * @access Private (Common/Admin/Master)
 */
router.get('/',
  authenticate,
  apiLimiter,
  trainingValidation.query,
  trainingDeliveryController.getAllTrainingDeliveries
);

/**
 * @route GET /api/training-deliveries/employee/:employeeId
 * @desc Obter realizações de treinamento por funcionário
 * @access Private (Common/Admin/Master)
 */
router.get('/employee/:employeeId',
  authenticate,
  apiLimiter,
  trainingValidation.employeeId,
  trainingDeliveryController.getEmployeeTrainingDeliveries
);

/**
 * @route POST /api/training-deliveries
 * @desc Registrar nova realização de treinamento
 * @access Private (Admin/Master)
 */
router.post('/',
  authenticate,
  criticalLimiter,
  uploadCertificate,
  handleCertificateUploadError,
  sanitizeInput,
  trainingValidation.createTrainingDelivery,
  auditMiddleware('CREATE', 'TRAINING_DELIVERY'),
  trainingDeliveryController.registerTrainingDelivery
);

/**
 * @route PUT /api/training-deliveries/:id
 * @desc Atualizar realização de treinamento
 * @access Private (Admin/Master)
 */
router.put('/:id',
  authenticate,
  criticalLimiter,
  uploadCertificate,
  handleCertificateUploadError,
  sanitizeInput,
  trainingValidation.updateTrainingDelivery,
  auditMiddleware('TRAINING_DELIVERY_UPDATE', 'TRAINING_DELIVERY'),
  trainingDeliveryController.updateTrainingDelivery
);

/**
 * @route GET /api/training-deliveries/:id/certificate
 * @desc Download do certificado de treinamento
 * @access Private (Common/Admin/Master)
 */
router.get('/:id/certificate',
  authenticate,
  apiLimiter,
  trainingValidation.id,
  trainingDeliveryController.downloadCertificate
);

/**
 * @route PUT /api/training-deliveries/:id/cancel
 * @desc Cancelar realização de treinamento
 * @access Private (Admin/Master)
 */
router.put('/:id/cancel',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  trainingValidation.cancelTrainingDelivery,
  auditMiddleware('TRAINING_DELIVERY_CANCEL', 'TRAINING_DELIVERY'),
  trainingDeliveryController.cancelTrainingDelivery
);

/**
 * @route GET /api/training-deliveries/employees-status
 * @desc Obter status consolidado de treinamentos por colaborador
 * @access Private (Common/Admin/Master)
 */
router.get('/employees-status',
  authenticate,
  apiLimiter,
  trainingValidation.query,
  trainingDeliveryController.getEmployeesTrainingStatus
);

/**
 * @route GET /api/training-deliveries/:id/preview
 * @desc Preview do certificado de treinamento
 * @access Private (Common/Admin/Master)
 */
router.get('/:id/preview',
  authenticate,
  apiLimiter,
  trainingValidation.id,
  trainingDeliveryController.previewCertificate
);

/**
 * @route PUT /api/training-deliveries/:id/mark-renewed
 * @desc Marcar treinamento como renovado
 * @access Private (Common/Admin/Master)
 */
router.put('/:id/mark-renewed',
  authenticate,
  apiLimiter,
  sanitizeInput,
  auditMiddleware('mark_training_renewed'),
  trainingValidation.id,
  trainingDeliveryController.markTrainingAsRenewed
);

/**
 * @route GET /api/training-deliveries/:id/renewal-chain
 * @desc Buscar cadeia de renovações de um treinamento
 * @access Private (Common/Admin/Master)
 */
router.get('/:id/renewal-chain',
  authenticate,
  apiLimiter,
  trainingValidation.id,
  trainingDeliveryController.getTrainingRenewalChain
);

module.exports = router;
