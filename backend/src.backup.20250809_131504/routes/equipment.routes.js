const express = require('express');
const router = express.Router();
const equipmentController = require('../controllers/equipment.controller');
const { authenticate } = require('../middleware/auth');
const { equipmentValidation, sanitizeInput, queryValidation } = require('../middleware/validation');
const { criticalLimiter, apiLimiter } = require('../middleware/rateLimiting');

// Aplicar middleware de autenticação em todas as rotas
router.use(authenticate);
router.use(sanitizeInput);

// Rotas para EPIs
router.get('/', apiLimiter, queryValidation.pagination, equipmentController.getAllEquipments);
router.get('/search', apiLimiter, queryValidation.search, equipmentController.searchEquipments);
router.get('/:id', apiLimiter, equipmentController.getEquipmentById);
router.post('/', criticalLimiter, equipmentValidation.create, equipmentController.createEquipment);
router.put('/:id', criticalLimiter, equipmentValidation.update, equipmentController.updateEquipment);
router.delete('/:id', criticalLimiter, equipmentController.deleteEquipment);

module.exports = router;
