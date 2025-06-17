const express = require('express');
const employeeController = require('../controllers/employee.controller');
const { authenticate } = require('../middleware/auth');
const { employeeValidation, sanitizeInput, queryValidation } = require('../middleware/validation');
const { criticalLimiter, apiLimiter } = require('../middleware/rateLimiting');
const { authorizeAuxiliar, filterByAuxiliarUnits, restrictAuxiliarEditing } = require('../middleware/auxiliarAuth');

const router = express.Router();

// Get all employees for the current user's company
router.get(
  '/',
  authenticate,
  apiLimiter,
  sanitizeInput,
  queryValidation.pagination,
  authorizeAuxiliar(['view_employees']),
  filterByAuxiliarUnits,
  employeeController.getAllEmployees
);

// Get employee by ID
router.get(
  '/:id',
  authenticate,
  authorizeAuxiliar(['view_employees']),
  filterByAuxiliarUnits,
  employeeController.getEmployeeById
);

// Create a new employee (blocked for auxiliares)
router.post(
  '/',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  restrictAuxiliarEditing,
  employeeValidation.create,
  employeeController.createEmployee
);

// Update employee (blocked for auxiliares)
router.put(
  '/:id',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  restrictAuxiliarEditing,
  employeeValidation.update,
  employeeController.updateEmployee
);

// Delete employee (blocked for auxiliares)
router.delete(
  '/:id',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  restrictAuxiliarEditing,
  employeeValidation.delete,
  employeeController.deleteEmployee
);

// Get employee history
router.get(
  '/:id/history',
  authenticate,
  authorizeAuxiliar(['view_epi_history']),
  filterByAuxiliarUnits,
  employeeController.getEmployeeHistory
);

// Apply automatic EPI delivery for existing employees (Admin/Master only)
router.post(
  '/apply-auto-epi-delivery',
  authenticate,
  criticalLimiter,
  restrictAuxiliarEditing,
  employeeController.applyAutoEPIDelivery
);

module.exports = router;