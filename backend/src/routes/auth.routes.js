const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/auth.controller');
const { validate } = require('../middleware/validate');
const { loginLimiter } = require('../middleware/rateLimiting');

const router = express.Router();

// Login route com rate limiting
router.post(
  '/login',
  loginLimiter, // Aplicar rate limiting específico para login
  [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  validate,
  authController.login
);

// Refresh token route
router.post(
  '/refresh-token',
  authController.refreshToken
);

// Logout route
router.post(
  '/logout',
  authController.logout
);

module.exports = router;