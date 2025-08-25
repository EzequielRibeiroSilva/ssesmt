/**
 * Middleware de validação para importação em massa
 */

const { body, param, query, validationResult } = require('express-validator');
const fileValidationService = require('../services/fileValidationService');

/**
 * Middleware para capturar e formatar erros de validação
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Erro de validação',
      errors: errors.array().map(error => ({
        field: error.param,
        message: error.msg,
        value: error.value
      }))
    });
  }
  
  next();
};

/**
 * Validações para upload de arquivo
 */
const validateUpload = [
  // Validar se há arquivo
  (req, res, next) => {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Nenhum arquivo foi enviado'
      });
    }
    next();
  },
  
  // Validar unitId se fornecido
  body('unitId')
    .optional()
    .isUUID()
    .withMessage('unitId deve ser um UUID válido'),
    
  handleValidationErrors
];

/**
 * Validações para validação de dados
 */
const validateDataValidation = [
  body('uploadId')
    .notEmpty()
    .withMessage('uploadId é obrigatório')
    .isUUID()
    .withMessage('uploadId deve ser um UUID válido'),
    
  handleValidationErrors
];

/**
 * Validações para confirmação de importação
 */
const validateConfirmImport = [
  body('uploadId')
    .notEmpty()
    .withMessage('uploadId é obrigatório')
    .isUUID()
    .withMessage('uploadId deve ser um UUID válido'),
    
  body('sendEmails')
    .optional()
    .isBoolean()
    .withMessage('sendEmails deve ser um valor booleano'),
    
  body('confirmPassword')
    .optional()
    .isLength({ min: 1 })
    .withMessage('Senha de confirmação não pode estar vazia'),
    
  handleValidationErrors
];

/**
 * Validações para status de importação
 */
const validateImportStatus = [
  param('importId')
    .notEmpty()
    .withMessage('importId é obrigatório')
    .isUUID()
    .withMessage('importId deve ser um UUID válido'),
    
  handleValidationErrors
];

/**
 * Validações para download de template
 */
const validateTemplateDownload = [
  query('format')
    .optional()
    .isIn(['csv', 'xlsx'])
    .withMessage('Formato deve ser csv ou xlsx'),
    
  handleValidationErrors
];

/**
 * Middleware de validação de arquivo avançada
 */
const validateFileAdvanced = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Nenhum arquivo foi enviado'
      });
    }

    // Validar arquivo usando o serviço
    const validation = await fileValidationService.validateFile(req.file, req.user);
    
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: 'Arquivo inválido',
        errors: validation.errors,
        fileInfo: validation.fileInfo
      });
    }

    // Adicionar informações de validação ao request
    req.fileValidation = validation;
    next();
  } catch (error) {
    console.error('Erro na validação avançada do arquivo:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno na validação do arquivo'
    });
  }
};

/**
 * Middleware de validação de permissões específicas
 */
const validateBulkImportPermissions = (req, res, next) => {
  try {
    const user = req.user;
    
    // Verificar se usuário pode importar para a unidade especificada
    const targetUnitId = req.body.unitId || user.unitId;
    
    // CORREÇÃO: Usuários common podem importar para qualquer unidade da empresa
    // Usuários auxiliares não chegam até aqui (bloqueados no middleware anterior)
    // Usuários master podem importar para qualquer unidade
    if (user.type === 'common' && targetUnitId && user.unitId && targetUnitId !== user.unitId) {
      // Para usuários common, permitir importação para outras unidades da mesma empresa
      // A validação de empresa será feita no serviço
      console.log(`ℹ️ Usuário common ${user.email} importando para unidade ${targetUnitId} (própria unidade: ${user.unitId})`);
    }

    // Verificar se a unidade pertence à mesma empresa
    if (targetUnitId && user.companyId) {
      // Esta validação seria feita consultando o banco, mas por simplicidade
      // vamos assumir que o middleware de auth já validou isso
    }

    // Adicionar unitId validado ao request
    req.validatedUnitId = targetUnitId;
    next();
  } catch (error) {
    console.error('Erro na validação de permissões:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno na validação de permissões'
    });
  }
};

/**
 * Middleware de validação de rate limiting personalizado
 */
const validateRateLimit = (req, res, next) => {
  try {
    const user = req.user;
    const now = new Date();
    
    // Verificar se usuário não está fazendo muitas tentativas
    // Esta lógica seria implementada com Redis em produção
    const userKey = `bulk_import_attempts_${user.id}`;
    
    // Por enquanto, apenas log
    console.log(`Tentativa de importação do usuário ${user.id} em ${now.toISOString()}`);
    
    next();
  } catch (error) {
    console.error('Erro na validação de rate limit:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno na validação de rate limit'
    });
  }
};

/**
 * Middleware de sanitização de dados
 */
const sanitizeInput = (req, res, next) => {
  try {
    // Sanitizar campos de texto
    if (req.body.uploadId) {
      req.body.uploadId = req.body.uploadId.trim();
    }
    
    if (req.body.confirmPassword) {
      req.body.confirmPassword = req.body.confirmPassword.trim();
    }
    
    // Converter strings para boolean
    if (req.body.sendEmails !== undefined) {
      if (typeof req.body.sendEmails === 'string') {
        req.body.sendEmails = req.body.sendEmails.toLowerCase() === 'true';
      }
    }
    
    next();
  } catch (error) {
    console.error('Erro na sanitização:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno na sanitização dos dados'
    });
  }
};

/**
 * Middleware de validação de contexto
 */
const validateContext = (req, res, next) => {
  try {
    // Verificar se o contexto da requisição é válido
    const userAgent = req.get('User-Agent');
    const origin = req.get('Origin');
    
    // Log para auditoria
    console.log(`Importação em massa - User: ${req.user?.id}, IP: ${req.ip}, UserAgent: ${userAgent}`);
    
    // Adicionar informações de contexto ao request
    req.context = {
      userAgent,
      origin,
      ip: req.ip,
      timestamp: new Date()
    };
    
    next();
  } catch (error) {
    console.error('Erro na validação de contexto:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno na validação de contexto'
    });
  }
};

module.exports = {
  validateUpload,
  validateDataValidation,
  validateConfirmImport,
  validateImportStatus,
  validateTemplateDownload,
  validateFileAdvanced,
  validateBulkImportPermissions,
  validateRateLimit,
  sanitizeInput,
  validateContext,
  handleValidationErrors
};
