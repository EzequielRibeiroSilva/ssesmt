const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const employeeEventController = require('../controllers/employeeEvent.controller');

// Middleware de autenticação para todas as rotas
router.use(authenticate);

// Validações para criação de evento
const createEventValidation = [
  body('employeeId')
    .notEmpty()
    .withMessage('ID do colaborador é obrigatório')
    .isUUID()
    .withMessage('ID do colaborador deve ser um UUID válido'),
  
  body('eventType')
    .notEmpty()
    .withMessage('Tipo de evento é obrigatório')
    .isIn(['function_change', 'sector_change', 'status_change', 'unit_transfer'])
    .withMessage('Tipo de evento inválido'),
  
  body('previousValue')
    .notEmpty()
    .withMessage('Valor anterior é obrigatório')
    .isLength({ min: 1, max: 255 })
    .withMessage('Valor anterior deve ter entre 1 e 255 caracteres'),
  
  body('newValue')
    .notEmpty()
    .withMessage('Novo valor é obrigatório')
    .isLength({ min: 1, max: 255 })
    .withMessage('Novo valor deve ter entre 1 e 255 caracteres'),
  
  body('reason')
    .notEmpty()
    .withMessage('Motivo é obrigatório')
    .isLength({ min: 5, max: 1000 })
    .withMessage('Motivo deve ter entre 5 e 1000 caracteres')
];

// Rotas
router.post('/', createEventValidation, validate, employeeEventController.createEmployeeEvent);
router.get('/employee/:employeeId', employeeEventController.getEmployeeEvents);
router.get('/all', employeeEventController.getAllEvents);
router.get('/stats', employeeEventController.getEventStats);

module.exports = router;
