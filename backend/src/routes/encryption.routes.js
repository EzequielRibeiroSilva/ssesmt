const express = require('express');
const encryptionController = require('../controllers/encryption.controller');
const { authenticate } = require('../middleware/auth');
const { criticalLimiter, apiLimiter } = require('../middleware/rateLimiting');
const { sanitizeInput } = require('../middleware/validation');

const router = express.Router();

// Aplicar middleware de autenticação em todas as rotas
router.use(authenticate);
router.use(sanitizeInput);

/**
 * @route GET /api/encryption/stats
 * @desc Obter estatísticas de criptografia
 * @access Admin/Master
 */
router.get('/stats', 
  apiLimiter,
  encryptionController.getStats
);

/**
 * @route POST /api/encryption/migrate
 * @desc Migrar dados existentes para formato criptografado
 * @access Master only
 */
router.post('/migrate',
  criticalLimiter,
  encryptionController.migrateData
);

/**
 * @route POST /api/encryption/rotate-keys
 * @desc Rotacionar chaves de criptografia
 * @access Master only
 */
router.post('/rotate-keys',
  criticalLimiter,
  encryptionController.rotateKeys
);

/**
 * @route GET /api/encryption/validate
 * @desc Validar integridade dos dados criptografados
 * @access Admin/Master
 */
router.get('/validate',
  apiLimiter,
  encryptionController.validateIntegrity
);

/**
 * @route POST /api/encryption/configure
 * @desc Configurar criptografia (habilitar/desabilitar)
 * @access Master only
 */
router.post('/configure',
  criticalLimiter,
  encryptionController.configure
);

module.exports = router;
