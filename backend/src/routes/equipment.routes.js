const express = require('express');
const router = express.Router();
const equipmentController = require('../controllers/equipment.controller');
const { authenticate } = require('../middleware/auth');

// Aplicar middleware de autenticação em todas as rotas
router.use(authenticate);

// Rotas para EPIs
router.get('/', equipmentController.getAllEquipments);
router.get('/search', equipmentController.searchEquipments);
router.get('/:id', equipmentController.getEquipmentById);
router.post('/', equipmentController.createEquipment);
router.put('/:id', equipmentController.updateEquipment);
router.delete('/:id', equipmentController.deleteEquipment);

module.exports = router;
