const { body, param, query, validationResult } = require('express-validator');
const { Training } = require('../models');

// Middleware para capturar erros de validação
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Dados inválidos',
      errors: errors.array()
    });
  }
  next();
};

// Validações para criação de treinamento
const createTrainingValidation = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nome do treinamento é obrigatório')
    .isLength({ min: 3, max: 255 })
    .withMessage('Nome deve ter entre 3 e 255 caracteres'),
    
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Descrição deve ter no máximo 1000 caracteres'),
    
  body('category')
    .notEmpty()
    .withMessage('Categoria é obrigatória')
    .isIn(['EPI', 'SEGURANCA', 'SAUDE', 'AMBIENTAL', 'OPERACIONAL', 'OUTROS'])
    .withMessage('Categoria inválida'),
    
  body('defaultValidityMonths')
    .optional()
    .isInt({ min: 1, max: 120 })
    .withMessage('Validade deve ser entre 1 e 120 meses'),
    
  body('requiresCertificate')
    .optional()
    .isBoolean()
    .withMessage('requiresCertificate deve ser true ou false'),
    
  body('requiresSignature')
    .optional()
    .isBoolean()
    .withMessage('requiresSignature deve ser true ou false'),
    
  body('normativeReference')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Referência normativa deve ter no máximo 100 caracteres'),
    
  handleValidationErrors
];

// Validações para atualização de treinamento
const updateTrainingValidation = [
  param('id')
    .isUUID()
    .withMessage('ID do treinamento deve ser um UUID válido'),
    
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Nome do treinamento não pode estar vazio')
    .isLength({ min: 3, max: 255 })
    .withMessage('Nome deve ter entre 3 e 255 caracteres'),
    
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Descrição deve ter no máximo 1000 caracteres'),
    
  body('category')
    .optional()
    .isIn(['EPI', 'SEGURANCA', 'SAUDE', 'AMBIENTAL', 'OPERACIONAL', 'OUTROS'])
    .withMessage('Categoria inválida'),
    
  body('defaultValidityMonths')
    .optional()
    .isInt({ min: 1, max: 120 })
    .withMessage('Validade deve ser entre 1 e 120 meses'),
    
  body('requiresCertificate')
    .optional()
    .isBoolean()
    .withMessage('requiresCertificate deve ser true ou false'),
    
  body('requiresSignature')
    .optional()
    .isBoolean()
    .withMessage('requiresSignature deve ser true ou false'),
    
  body('normativeReference')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Referência normativa deve ter no máximo 100 caracteres'),
    
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive deve ser true ou false'),
    
  handleValidationErrors
];

// Validações para registro de realização de treinamento
const createTrainingDeliveryValidation = [
  body('employeeId')
    .notEmpty()
    .withMessage('ID do funcionário é obrigatório')
    .isUUID()
    .withMessage('ID do funcionário deve ser um UUID válido'),
    
  body('trainingId')
    .notEmpty()
    .withMessage('ID do treinamento é obrigatório')
    .isUUID()
    .withMessage('ID do treinamento deve ser um UUID válido'),
    
  body('trainingDate')
    .notEmpty()
    .withMessage('Data do treinamento é obrigatória')
    .isISO8601()
    .withMessage('Data do treinamento deve estar no formato ISO 8601')
    .custom((value) => {
      const date = new Date(value);
      const now = new Date();
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(now.getFullYear() - 1);
      
      if (date > now) {
        throw new Error('Data do treinamento não pode ser futura');
      }
      
      if (date < oneYearAgo) {
        throw new Error('Data do treinamento não pode ser anterior a 1 ano');
      }
      
      return true;
    }),
    
  body('instructorName')
    .trim()
    .notEmpty()
    .withMessage('Nome do instrutor é obrigatório')
    .isLength({ min: 2, max: 255 })
    .withMessage('Nome do instrutor deve ter entre 2 e 255 caracteres'),
    
  body('instructorEntity')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Entidade do instrutor deve ter no máximo 255 caracteres'),
    
  body('validityMonths')
    .optional()
    .isInt({ min: 1, max: 120 })
    .withMessage('Validade deve ser entre 1 e 120 meses'),
    
  body('employeeConfirmation')
    .optional()
    .isBoolean()
    .withMessage('Confirmação do funcionário deve ser true ou false'),
    
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Observações devem ter no máximo 1000 caracteres'),
    
  handleValidationErrors
];

// Validações para atualização de realização de treinamento
const updateTrainingDeliveryValidation = [
  param('id')
    .isUUID()
    .withMessage('ID da realização deve ser um UUID válido'),
    
  body('instructorName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Nome do instrutor não pode estar vazio')
    .isLength({ min: 2, max: 255 })
    .withMessage('Nome do instrutor deve ter entre 2 e 255 caracteres'),
    
  body('instructorEntity')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Entidade do instrutor deve ter no máximo 255 caracteres'),
    
  body('validityMonths')
    .optional()
    .isInt({ min: 1, max: 120 })
    .withMessage('Validade deve ser entre 1 e 120 meses'),
    
  body('employeeConfirmation')
    .optional()
    .isBoolean()
    .withMessage('Confirmação do funcionário deve ser true ou false'),
    
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Observações devem ter no máximo 1000 caracteres'),
    
  body('status')
    .optional()
    .isIn(['ativo', 'vencido', 'cancelado'])
    .withMessage('Status inválido'),
    
  handleValidationErrors
];

// Validações para cancelamento
const cancelTrainingDeliveryValidation = [
  param('id')
    .isUUID()
    .withMessage('ID da realização deve ser um UUID válido'),
    
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Motivo deve ter no máximo 500 caracteres'),
    
  handleValidationErrors
];

// Validações para consultas
const queryValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Página deve ser um número inteiro maior que 0'),
    
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limite deve ser entre 1 e 100'),
    
  query('unitId')
    .optional()
    .isUUID()
    .withMessage('ID da unidade deve ser um UUID válido'),
    
  query('employeeId')
    .optional()
    .isUUID()
    .withMessage('ID do funcionário deve ser um UUID válido'),
    
  query('trainingId')
    .optional()
    .isUUID()
    .withMessage('ID do treinamento deve ser um UUID válido'),
    
  query('status')
    .optional()
    .custom((value) => {
      // Permitir string vazia ou valores válidos
      if (value === '' || value === undefined || value === null) {
        return true;
      }
      return ['good', 'attention', 'urgent', 'critical', 'ativo', 'vencido', 'cancelado'].includes(value);
    })
    .withMessage('Status inválido'),

  // Permitir parâmetro _t (timestamp) usado pelo frontend para cache busting
  query('_t')
    .optional()
    .isNumeric()
    .withMessage('Timestamp deve ser numérico'),

  handleValidationErrors
];

// Validações para parâmetros de ID
const idValidation = [
  param('id')
    .isUUID()
    .withMessage('ID deve ser um UUID válido'),

  handleValidationErrors
];

// Validações para parâmetros de employeeId
const employeeIdValidation = [
  param('employeeId')
    .isUUID()
    .withMessage('ID do colaborador deve ser um UUID válido'),

  handleValidationErrors
];

module.exports = {
  createTraining: createTrainingValidation,
  updateTraining: updateTrainingValidation,
  createTrainingDelivery: createTrainingDeliveryValidation,
  updateTrainingDelivery: updateTrainingDeliveryValidation,
  cancelTrainingDelivery: cancelTrainingDeliveryValidation,
  query: queryValidation,
  id: idValidation,
  employeeId: employeeIdValidation
};
