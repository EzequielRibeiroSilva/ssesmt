const express = require('express');
const { body } = require('express-validator');
const employeeController = require('../controllers/employee.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Get all employees for the current user's company
router.get(
  '/',
  authenticate,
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
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('matricula').notEmpty().withMessage('Matricula is required'),
    body('setor').notEmpty().withMessage('Setor is required'),
    body('funcao').notEmpty().withMessage('Funcao is required'),
    body('admissao').isISO8601().withMessage('Admissao must be a valid date'),
    body('status').optional().isIn(['ativo', 'afastado', 'desligado']).withMessage('Status must be ativo, afastado, or desligado')
  ],
  validate,
  employeeController.createEmployee
);

// Update employee
router.put(
  '/:id',
  authenticate,
  [
    body('name').optional().notEmpty().withMessage('Name cannot be empty'),
    body('matricula').optional().notEmpty().withMessage('Matricula cannot be empty'),
    body('setor').optional().notEmpty().withMessage('Setor cannot be empty'),
    body('funcao').optional().notEmpty().withMessage('Funcao cannot be empty'),
    body('admissao').optional().isISO8601().withMessage('Admissao must be a valid date'),
    body('status').optional().isIn(['ativo', 'afastado', 'desligado']).withMessage('Status must be ativo, afastado, or desligado')
  ],
  validate,
  employeeController.updateEmployee
);

// Delete employee
router.delete(
  '/:id',
  authenticate,
  employeeController.deleteEmployee
);

// Get employee history
router.get(
  '/:id/history',
  authenticate,
  employeeController.getEmployeeHistory
);

module.exports = router;