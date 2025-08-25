const express = require('express');
const { body } = require('express-validator');
const companyController = require('../controllers/company.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Get all companies (master only)
router.get(
  '/',
  authenticate,
  authorize('master'),
  companyController.getAllCompanies
);

// Get company by ID
router.get(
  '/:id',
  authenticate,
  companyController.getCompanyById
);

// Create a new company (master only)
router.post(
  '/',
  authenticate,
  authorize('master'),
  [
    body('name').notEmpty().withMessage('Company name is required'),
    body('cnpj').notEmpty().withMessage('CNPJ is required'),
    body('userId').optional().isUUID().withMessage('Invalid user ID format'),
    body('status').optional().isIn(['ativo', 'inativo']).withMessage('Status must be either ativo or inativo')
  ],
  validate,
  companyController.createCompany
);

// Update company
router.put(
  '/:id',
  authenticate,
  [
    body('name').optional().notEmpty().withMessage('Company name cannot be empty'),
    body('cnpj').optional().notEmpty().withMessage('CNPJ cannot be empty'),
    body('status').optional().isIn(['ativo', 'inativo']).withMessage('Status must be either ativo or inativo')
  ],
  validate,
  companyController.updateCompany
);

// Delete company (master only)
router.delete(
  '/:id',
  authenticate,
  authorize('master'),
  companyController.deleteCompany
);

module.exports = router;