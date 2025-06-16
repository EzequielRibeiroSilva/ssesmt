const express = require('express');
const functionController = require('../controllers/function.controller');
const { authenticate } = require('../middleware/auth');
const { apiLimiter, criticalLimiter } = require('../middleware/rateLimiting');
const { sanitizeInput, functionValidation } = require('../middleware/validation');

const router = express.Router();

// Aplicar middleware de autenticação em todas as rotas
router.use(authenticate);
router.use(sanitizeInput);

/**
 * @route GET /api/functions
 * @desc Listar todas as funções da empresa
 * @access Private (Common/Admin/Master)
 */
router.get('/',
  apiLimiter,
  functionController.getAllFunctions
);

/**
 * @route GET /api/functions/by-sector/:sectorId
 * @desc Listar funções de um setor específico
 * @access Private (Common/Admin/Master)
 */
router.get('/by-sector/:sectorId',
  apiLimiter,
  functionController.getFunctionsBySector
);

/**
 * @route GET /api/functions/:id
 * @desc Obter uma função específica com seus EPIs
 * @access Private (Common/Admin/Master)
 */
router.get('/:id', 
  apiLimiter,
  functionController.getFunctionById
);

/**
 * @route POST /api/functions
 * @desc Criar nova função
 * @access Private (Admin/Master)
 */
router.post('/',
  criticalLimiter,
  functionValidation.create,
  functionController.createFunction
);

/**
 * @route PUT /api/functions/:id
 * @desc Atualizar função
 * @access Private (Admin/Master)
 */
router.put('/:id',
  criticalLimiter,
  functionValidation.update,
  functionController.updateFunction
);

/**
 * @route DELETE /api/functions/:id
 * @desc Excluir função
 * @access Private (Admin/Master)
 */
router.delete('/:id',
  criticalLimiter,
  functionController.deleteFunction
);

/**
 * @route GET /api/functions/:id/equipments
 * @desc Obter EPIs de uma função
 * @access Private (Common/Admin/Master)
 */
router.get('/:id/equipments',
  apiLimiter,
  functionController.getFunctionEquipments
);

/**
 * @route POST /api/functions/:id/equipments
 * @desc Vincular EPI à função
 * @access Private (Admin/Master)
 */
router.post('/:id/equipments',
  criticalLimiter,
  functionValidation.linkEquipment,
  functionController.linkEquipmentToFunction
);

/**
 * @route DELETE /api/functions/:id/equipments/:equipmentId
 * @desc Desvincular EPI da função
 * @access Private (Admin/Master)
 */
router.delete('/:id/equipments/:equipmentId',
  criticalLimiter,
  functionController.unlinkEquipmentFromFunction
);

/**
 * @route PUT /api/functions/:id/equipments/:equipmentId
 * @desc Atualizar configuração de EPI na função
 * @access Private (Admin/Master)
 */
router.put('/:id/equipments/:equipmentId',
  criticalLimiter,
  functionValidation.updateEquipmentConfig,
  functionController.updateEquipmentConfig
);

/**
 * @route GET /api/functions/:id/available-equipments
 * @desc Obter EPIs disponíveis para vincular à função
 * @access Private (Admin/Master)
 */
router.get('/:id/available-equipments',
  apiLimiter,
  functionController.getAvailableEquipments
);

/**
 * @route GET /api/functions/employee/:employeeId/equipments
 * @desc Obter EPIs filtrados por função do colaborador
 * @access Private (Common/Admin/Master)
 * @description Esta é a rota principal para o filtro na entrega de EPIs
 */
router.get('/employee/:employeeId/equipments',
  apiLimiter,
  functionController.getEquipmentsByEmployee
);

module.exports = router;
