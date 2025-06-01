const express = require('express');
const { body } = require('express-validator');
const epiController = require('../controllers/epi.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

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
  epiController.createEquipment
);

router.put(
  '/equipment/:id',
  authenticate,
  epiController.updateEquipment
);

router.delete(
  '/equipment/:id',
  authenticate,
  epiController.deleteEquipment
);

// Delivery routes
router.post(
  '/delivery',
  authenticate,
  [
    body('employeeId').isUUID().withMessage('Valid employee ID is required'),
    body('equipmentCA').notEmpty().withMessage('Equipment CA is required'),
    body('description').notEmpty().withMessage('Equipment description is required'),
    body('deliveryDate').isISO8601().withMessage('Valid delivery date is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('deliveryType').isIn(['entrega', 'devolucao']).withMessage('Delivery type must be either entrega or devolucao')
  ],
  validate,
  epiController.registerDelivery
);

router.get(
  '/delivery/employee/:employeeId',
  authenticate,
  epiController.getEmployeeDeliveries
);

router.put(
  '/delivery/:id',
  authenticate,
  epiController.updateDelivery
);

module.exports = router;