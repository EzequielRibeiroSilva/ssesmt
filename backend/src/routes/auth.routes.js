const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/auth.controller');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Login route
router.post(
  '/login',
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