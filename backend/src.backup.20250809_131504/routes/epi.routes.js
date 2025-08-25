const express = require('express');
const epiController = require('../controllers/epi.controller');
const { authenticate } = require('../middleware/auth');
const { epiDeliveryValidation, equipmentValidation, sanitizeInput, queryValidation } = require('../middleware/validation');
const { criticalLimiter, apiLimiter } = require('../middleware/rateLimiting');
const { auditMiddleware } = require('../middleware/auditMiddleware');

const router = express.Router();

// Equipment routes
router.get(
  '/equipment',
  authenticate,
  apiLimiter,
  sanitizeInput,
  epiController.getAllEquipment
);

router.get(
  '/equipment/:id',
  authenticate,
  apiLimiter,
  sanitizeInput,
  epiController.getEquipmentById
);

router.post(
  '/equipment',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  equipmentValidation.create,
  auditMiddleware('EQUIPMENT_CREATE', 'EQUIPMENT'),
  epiController.createEquipment
);

router.put(
  '/equipment/:id',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  equipmentValidation.update,
  auditMiddleware('EQUIPMENT_UPDATE', 'EQUIPMENT'),
  epiController.updateEquipment
);

router.delete(
  '/equipment/:id',
  authenticate,
  auditMiddleware('EQUIPMENT_DELETE', 'EQUIPMENT'),
  epiController.deleteEquipment
);

// Delivery routes
router.post(
  '/delivery',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  epiDeliveryValidation.create,
  auditMiddleware('EPI_DELIVERY_CREATE', 'EPI_DELIVERY'),
  epiController.registerDelivery
);

router.get(
  '/delivery/employee/:employeeId',
  authenticate,
  epiController.getEmployeeDeliveries
);

router.get(
  '/delivery/employee/:employeeId/download-form',
  authenticate,
  epiController.downloadEmployeeEPIForm
);


router.get(
  '/delivery/employee/:employeeId/form-data',
  authenticate,
  apiLimiter,
  epiController.getEmployeeEPIFormData
);

router.get(
  '/delivery/employee/:employeeId/generate-pdf',
  authenticate,
  apiLimiter,
  auditMiddleware('EPI_FORM_PDF_GENERATE', 'REPORT'),
  epiController.generateEmployeeEPIFormPDF
);

router.get(
  '/delivery/employee/:employeeId/generate-pdf-simple',
  authenticate,
  apiLimiter,
  auditMiddleware('EPI_FORM_PDF_GENERATE', 'REPORT'),
  epiController.generateEmployeeEPIFormPDFSimple
);

router.put(
  '/delivery/:id',
  authenticate,
  auditMiddleware('EPI_DELIVERY_UPDATE', 'EPI_DELIVERY'),
  epiController.updateDelivery
);

module.exports = router;