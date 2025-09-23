const express = require('express');
const epiController = require('../controllers/epi.controller');
const { authenticate } = require('../middleware/auth');
const { epiDeliveryValidation, equipmentValidation, sanitizeInput, queryValidation } = require('../middleware/validation');
const { criticalLimiter, apiLimiter } = require('../middleware/rateLimiting');
const { auditMiddleware } = require('../middleware/auditMiddleware');
const { authorizeAuxiliar, filterByAuxiliarUnits } = require('../middleware/auxiliarAuth');
const { invalidateDashboardCache } = require('../middleware/cacheInvalidation');

const router = express.Router();

// Equipment routes
router.get(
  '/equipment',
  authenticate,
  authorizeAuxiliar(['view_equipment']),
  filterByAuxiliarUnits,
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
  authorizeAuxiliar(['register_epi_delivery']),
  filterByAuxiliarUnits,
  criticalLimiter,
  sanitizeInput,
  epiDeliveryValidation.create,
  auditMiddleware('EPI_DELIVERY_CREATE', 'EPI_DELIVERY'),
  invalidateDashboardCache,
  epiController.registerDelivery
);

router.get(
  '/delivery/employee/:employeeId',
  authenticate,
  authorizeAuxiliar(['view_epi_history']),
  filterByAuxiliarUnits,
  epiController.getEmployeeDeliveries
);

router.get(
  '/delivery/employee/:employeeId/download-form',
  authenticate,
  authorizeAuxiliar(['generate_epi_form']),
  filterByAuxiliarUnits,
  epiController.downloadEmployeeEPIForm
);

router.get(
  '/delivery/employee/:employeeId/form-data',
  authenticate,
  apiLimiter,
  authorizeAuxiliar(['generate_epi_form']),
  filterByAuxiliarUnits,
  epiController.getEmployeeEPIFormData
);

router.get(
  '/delivery/employee/:employeeId/generate-pdf',
  authenticate,
  apiLimiter,
  authorizeAuxiliar(['generate_epi_form']),
  filterByAuxiliarUnits,
  auditMiddleware('EPI_FORM_PDF_GENERATE', 'REPORT'),
  epiController.generateEmployeeEPIFormPDF
);

router.get(
  '/delivery/employee/:employeeId/generate-pdf-simple',
  authenticate,
  apiLimiter,
  authorizeAuxiliar(['generate_epi_form']),
  filterByAuxiliarUnits,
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