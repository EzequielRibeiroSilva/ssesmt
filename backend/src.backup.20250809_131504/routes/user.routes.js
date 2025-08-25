const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/user.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Get current user profile
router.get(
  '/profile',
  authenticate,
  userController.getProfile
);

// Update user profile
router.put(
  '/profile',
  authenticate,
  [
    body('email').optional().isEmail().withMessage('Please provide a valid email'),
    body('password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
  ],
  validate,
  userController.updateProfile
);

// Create a new user (master only)
router.post(
  '/',
  authenticate,
  authorize('master'),
  [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('type').isIn(['master', 'common']).withMessage('Type must be either master or common'),
    body('status').optional().isIn(['ativo', 'inativo']).withMessage('Status must be either ativo or inativo'),
    body('accountType').optional().isIn(['simple', 'multi']).withMessage('Account type must be either simple or multi'),
    body('unitLimit').optional().isInt({ min: 1, max: 100 }).withMessage('Unit limit must be between 1 and 100'),
    body('companyName').optional().notEmpty().withMessage('Company name cannot be empty'),
    body('cnpj').optional().custom((value) => {
      if (value) {
        // Remove formatação e verifica se tem 14 dígitos
        const cleanCnpj = value.replace(/[^\d]/g, '');
        if (cleanCnpj.length !== 14) {
          throw new Error('CNPJ deve ter 14 dígitos');
        }
      }
      return true;
    })
  ],
  validate,
  userController.createUser
);

// Get all users (master only)
router.get(
  '/',
  authenticate,
  authorize('master'),
  userController.getAllUsers
);

// Get user by ID (master only)
router.get(
  '/:id',
  authenticate,
  authorize('master'),
  userController.getUserById
);

// Update user (master only)
router.put(
  '/:id',
  authenticate,
  authorize('master'),
  [
    body('name').optional().isString().withMessage('Name must be a string'),
    body('email').optional().isEmail().withMessage('Please provide a valid email'),
    body('phone').optional().isString().withMessage('Phone must be a string'),
    body('address').optional().isString().withMessage('Address must be a string'),
    body('password').optional().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('type').optional().isIn(['master', 'common']).withMessage('Type must be either master or common'),
    body('status').optional().isIn(['ativo', 'inativo']).withMessage('Status must be either ativo or inativo'),
    body('accountType').optional().isIn(['simple', 'multi']).withMessage('Account type must be either simple or multi'),
    body('unitLimit').optional().isInt({ min: 1, max: 100 }).withMessage('Unit limit must be between 1 and 100'),
    body('companyName').optional().isString().withMessage('Company name must be a string'),
    body('cnpj').optional().custom((value) => {
      if (value) {
        // Remove formatação e verifica se tem 14 dígitos
        const cleanCnpj = value.replace(/[^\d]/g, '');
        if (cleanCnpj.length !== 14) {
          throw new Error('CNPJ deve ter 14 dígitos');
        }
      }
      return true;
    })
  ],
  validate,
  userController.updateUser
);

// Reset user password (master only)
router.post(
  '/reset-password',
  authenticate,
  authorize('master'),
  [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters')
  ],
  validate,
  userController.resetPassword
);

// Delete user (master only)
router.delete(
  '/:id',
  authenticate,
  authorize('master'),
  userController.deleteUser
);

module.exports = router;