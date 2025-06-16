const express = require('express');
const authController = require('../controllers/auth.controller');
const { authValidation, sanitizeInput } = require('../middleware/validation');
const { loginLimiter, suspiciousActivityDetector } = require('../middleware/rateLimiting');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Login route com rate limiting
router.post(
  '/login',
  suspiciousActivityDetector,
  loginLimiter,
  sanitizeInput,
  authValidation.login,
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