const { body, param, validationResult } = require('express-validator');

/**
 * Middleware para tratar erros de validação
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: 'Dados inválidos',
      errors: errors.array()
    });
  }
  next();
};

/**
 * Validação para buscar treinamentos renováveis
 */
const validateGetRenewableTrainings = [
  param('employeeId')
    .isUUID()
    .withMessage('ID do colaborador deve ser um UUID válido'),
  handleValidationErrors
];

/**
 * Validação para registrar renovação
 */
const validateRegisterRenewal = [
  body('employeeId')
    .isUUID()
    .withMessage('ID do colaborador deve ser um UUID válido'),
  
  body('trainingId')
    .isUUID()
    .withMessage('ID do treinamento deve ser um UUID válido'),
  
  body('renewsDeliveryId')
    .isUUID()
    .withMessage('ID do treinamento a ser renovado deve ser um UUID válido'),
  
  body('trainingDate')
    .isISO8601()
    .withMessage('Data do treinamento deve estar no formato ISO8601')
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
    .isLength({ min: 2, max: 255 })
    .withMessage('Nome do instrutor deve ter entre 2 e 255 caracteres')
    .matches(/^[a-zA-ZÀ-ÿ\s]+$/)
    .withMessage('Nome do instrutor deve conter apenas letras e espaços'),
  
  body('instructorEntity')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Entidade do instrutor deve ter no máximo 255 caracteres'),
  
  body('validityMonths')
    .optional()
    .isInt({ min: 1, max: 120 })
    .withMessage('Validade deve ser entre 1 e 120 meses'),
  
  body('renewalNotes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Observações da renovação devem ter no máximo 1000 caracteres'),
  
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Observações devem ter no máximo 1000 caracteres'),
  
  body('certificateFile')
    .optional()
    .isString()
    .withMessage('Arquivo do certificado deve ser uma string'),
  
  body('certificateOriginalName')
    .optional()
    .isString()
    .withMessage('Nome original do certificado deve ser uma string'),
  
  handleValidationErrors
];

/**
 * Validação para timeline de treinamentos
 */
const validateGetTrainingTimeline = [
  param('employeeId')
    .isUUID()
    .withMessage('ID do colaborador deve ser um UUID válido'),
  
  param('trainingType')
    .isUUID()
    .withMessage('ID do tipo de treinamento deve ser um UUID válido'),
  
  handleValidationErrors
];

module.exports = {
  validateGetRenewableTrainings,
  validateRegisterRenewal,
  validateGetTrainingTimeline
};
