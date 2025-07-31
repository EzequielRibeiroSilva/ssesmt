const express = require('express');
const { body } = require('express-validator');
const unitController = require('../controllers/unit.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Obter informações de limite do usuário
router.get(
  '/limit-info',
  authenticate,
  unitController.getUserLimitInfo
);

// Listar todas as unidades da empresa do usuário
router.get(
  '/',
  authenticate,
  unitController.getAllUnits
);

// Buscar unidade por ID
router.get(
  '/:id',
  authenticate,
  unitController.getUnitById
);

// Criar nova unidade
router.post(
  '/',
  authenticate,
  [
    body('name').notEmpty().withMessage('Unit name is required'),
    body('cnpj').notEmpty().withMessage('CNPJ is required'),
    body('cnpj').isLength({ min: 14, max: 14 }).withMessage('CNPJ must have 14 digits'),
    body('address').optional().isString().withMessage('Address must be a string'),
    body('phone').optional().isString().withMessage('Phone must be a string'),
    body('email').optional().isEmail().withMessage('Email must be valid'),
    body('isMainUnit').optional().isBoolean().withMessage('isMainUnit must be boolean')
  ],
  validate,
  unitController.createUnit
);

// Atualizar unidade
router.put(
  '/:id',
  authenticate,
  [
    body('name').optional().notEmpty().withMessage('Unit name cannot be empty'),
    body('cnpj').optional().custom((value) => {
      if (!value) return true; // Opcional

      // Remove todos os caracteres não numéricos
      const cleanCNPJ = value.toString().replace(/\D/g, '');

      // Deve ter exatamente 14 dígitos
      if (cleanCNPJ.length !== 14) {
        throw new Error('CNPJ deve ter 14 dígitos');
      }

      return true;
    }).withMessage('CNPJ deve ter formato válido (14 dígitos)'),
    body('address').optional().isString().withMessage('Address must be a string'),
    body('phone').optional().isString().withMessage('Phone must be a string'),
    body('email').optional().isEmail().withMessage('Email must be valid'),
    body('status').optional().isIn(['ativo', 'inativo']).withMessage('Status must be ativo or inativo'),
    body('isMainUnit').optional().isBoolean().withMessage('isMainUnit must be boolean')
  ],
  validate,
  unitController.updateUnit
);

// Deletar unidade
router.delete(
  '/:id',
  authenticate,
  unitController.deleteUnit
);

module.exports = router;
