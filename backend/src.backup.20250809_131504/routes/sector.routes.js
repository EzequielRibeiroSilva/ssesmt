const express = require('express');
const router = express.Router();
const sectorController = require('../controllers/sector.controller');
const { authenticate } = require('../middleware/auth');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');

// Middleware de autenticação para todas as rotas
router.use(authenticate);

// Validações
const createSectorValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nome do setor é obrigatório')
    .isLength({ min: 2, max: 100 })
    .withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Descrição deve ter no máximo 500 caracteres')
];

const updateSectorValidation = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Nome do setor não pode estar vazio')
    .isLength({ min: 2, max: 100 })
    .withMessage('Nome deve ter entre 2 e 100 caracteres'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Descrição deve ter no máximo 500 caracteres'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive deve ser um valor booleano')
];

// Rotas
router.get('/', sectorController.getAllSectors);
router.get('/:id', sectorController.getSectorById);
router.post('/', createSectorValidation, validate, sectorController.createSector);
router.put('/:id', updateSectorValidation, validate, sectorController.updateSector);
router.delete('/:id', sectorController.deleteSector);

module.exports = router;
