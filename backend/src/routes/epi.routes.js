const express = require('express');
const { body } = require('express-validator');
const epiController = require('../controllers/epi.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { auditMiddleware } = require('../middleware/auditMiddleware');

const router = express.Router();

// Equipment routes
router.get(
  '/equipment',
  authenticate,
  epiController.getAllEquipment
);

router.get(
  '/equipment/:id',
  authenticate,
  epiController.getEquipmentById
);

router.post(
  '/equipment',
  authenticate,
  [
    body('ca').notEmpty().withMessage('CA number is required'),
    body('description').notEmpty().withMessage('Description is required')
  ],
  validate,
  auditMiddleware('EQUIPMENT_CREATE', 'EQUIPMENT'),
  epiController.createEquipment
);

router.put(
  '/equipment/:id',
  authenticate,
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

router.put(
  '/delivery/:id',
  authenticate,
  auditMiddleware('EPI_DELIVERY_UPDATE', 'EPI_DELIVERY'),
  epiController.updateDelivery
);

module.exports = router;