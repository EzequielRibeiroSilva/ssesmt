const express = require('express');
const employeeController = require('../controllers/employee.controller');
const { authenticate } = require('../middleware/auth');
const { employeeValidation, sanitizeInput, queryValidation } = require('../middleware/validation');
const { criticalLimiter, apiLimiter } = require('../middleware/rateLimiting');

const router = express.Router();

// Get all employees for the current user's company
router.get(
  '/',
  authenticate,
  apiLimiter,
  sanitizeInput,
  queryValidation.pagination,
  employeeController.getAllEmployees
);

// Get employee by ID
router.get(
  '/:id',
  authenticate,
  employeeController.getEmployeeById
);

// Create a new employee
router.post(
  '/',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  employeeValidation.create,
  employeeController.createEmployee
);

// Update employee
router.put(
  '/:id',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  employeeValidation.update,
  employeeController.updateEmployee
);

// Delete employee
router.delete(
  '/:id',
  authenticate,
  criticalLimiter,
  sanitizeInput,
  employeeValidation.delete,
  employeeController.deleteEmployee
);

// Get employee history
router.get(
  '/:id/history',
  authenticate,
  employeeController.getEmployeeHistory
);

module.exports = router;