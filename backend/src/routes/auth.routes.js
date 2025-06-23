const express = require('express');
const authController = require('../controllers/auth.controller');
const { authValidation, sanitizeInput } = require('../middleware/validation');
const {
  loginLimiter,
  suspiciousActivityDetector,
  passwordRecoveryLimiter,
  registrationLimiter
} = require('../middleware/rateLimiting');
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

// Health check route para Docker
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'ssesmt-backend'
  });
});

// TODO: Implementar rotas de recuperação de senha e registro
// com rate limiting rigoroso quando os controllers estiverem prontos

module.exports = router;