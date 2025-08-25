const express = require('express');
const auxiliarController = require('../controllers/auxiliar.controller');
const { authenticate, authorize } = require('../middleware/auth');
const { authorizeAuxiliar, filterByAuxiliarUnits } = require('../middleware/auxiliarAuth');
const { apiLimiter, criticalLimiter } = require('../middleware/rateLimiting');
const { sanitizeInput } = require('../middleware/validation');

const router = express.Router();

// Aplicar middleware de autenticação em todas as rotas
router.use(authenticate);
router.use(sanitizeInput);

/**
 * @route POST /api/auxiliares
 * @desc Criar novo auxiliar
 * @access Private (Common only)
 */
router.post('/',
  criticalLimiter,
  authorize('common'),
  auxiliarController.createAuxiliar
);

/**
 * @route GET /api/auxiliares
 * @desc Listar auxiliares criados pelo usuário comum
 * @access Private (Common only)
 */
router.get('/',
  apiLimiter,
  authorize('common'),
  auxiliarController.getAuxiliares
);

/**
 * @route GET /api/auxiliares/:id
 * @desc Buscar auxiliar por ID
 * @access Private (Common only)
 */
router.get('/:id',
  apiLimiter,
  authorize('common'),
  auxiliarController.getAuxiliarById
);

/**
 * @route PUT /api/auxiliares/:id/units
 * @desc Atualizar unidades do auxiliar
 * @access Private (Common only)
 */
router.put('/:id/units',
  criticalLimiter,
  authorize('common'),
  auxiliarController.updateAuxiliarUnits
);

/**
 * @route PATCH /api/auxiliares/:id/status
 * @desc Ativar/Desativar auxiliar
 * @access Private (Common only)
 */
router.patch('/:id/status',
  criticalLimiter,
  authorize('common'),
  auxiliarController.toggleAuxiliarStatus
);

/**
 * @route GET /api/auxiliares/my/units
 * @desc Obter unidades permitidas para o auxiliar logado
 * @access Private (Auxiliar only)
 */
router.get('/my/units',
  apiLimiter,
  authorize('auxiliar'),
  auxiliarController.getMyUnits
);

/**
 * @route GET /api/auxiliares/my/permissions
 * @desc Obter permissões do auxiliar logado
 * @access Private (Auxiliar only)
 */
router.get('/my/permissions',
  apiLimiter,
  authorize('auxiliar'),
  auxiliarController.getMyPermissions
);

module.exports = router;
