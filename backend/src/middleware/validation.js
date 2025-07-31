const { body, param, query, validationResult } = require('express-validator');
const validator = require('validator');
const xss = require('xss');

/**
 * Middleware principal de validação
 */
const validate = (req, res, next) => {
  console.log('🔍 [VALIDATION] === INICIANDO VALIDAÇÃO ===');
  console.log('📋 [VALIDATION] URL:', req.url);
  console.log('📋 [VALIDATION] Method:', req.method);
  console.log('📋 [VALIDATION] Body:', req.body);

  const errors = validationResult(req);
  console.log('🔍 [VALIDATION] Errors encontrados:', errors.array());

  if (!errors.isEmpty()) {
    console.log('❌ [VALIDATION] Validação falhou:', errors.array());
    return res.status(400).json({
      success: false,
      message: 'Dados de entrada inválidos',
      errors: errors.array().map(error => ({
        field: error.path || error.param,
        message: error.msg,
        value: error.value
      }))
    });
  }

  console.log('✅ [VALIDATION] Validação passou, chamando next()');
  next();
};

/**
 * Sanitização avançada de dados
 */
const sanitizeInput = (req, res, next) => {
  // Sanitizar body
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }

  // Sanitizar query parameters
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }

  // Sanitizar params
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }

  next();
};

/**
 * Sanitizar objeto recursivamente
 */
const sanitizeObject = (obj) => {
  if (obj === null || obj === undefined) return obj;
  
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }
  
  if (typeof obj === 'object') {
    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      sanitized[key] = sanitizeObject(value);
    }
    return sanitized;
  }
  
  if (typeof obj === 'string') {
    // Remover XSS
    let sanitized = xss(obj, {
      whiteList: {}, // Não permitir nenhuma tag HTML
      stripIgnoreTag: true,
      stripIgnoreTagBody: ['script']
    });
    
    // Trim espaços
    sanitized = sanitized.trim();
    
    // Normalizar quebras de linha
    sanitized = sanitized.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    
    return sanitized;
  }
  
  return obj;
};

/**
 * Validações para autenticação
 */
const authValidation = {
  login: [
    body('email')
      .isEmail()
      .withMessage('Email deve ter formato válido')
      .normalizeEmail()
      .isLength({ max: 255 })
      .withMessage('Email deve ter no máximo 255 caracteres'),

    body('password')
      .isLength({ min: 1, max: 128 })
      .withMessage('Senha deve ter entre 1 e 128 caracteres')
      .notEmpty()
      .withMessage('Senha é obrigatória'),

    validate
  ],

  register: [
    body('email')
      .isEmail()
      .withMessage('Email deve ter formato válido')
      .normalizeEmail()
      .isLength({ max: 255 })
      .withMessage('Email deve ter no máximo 255 caracteres'),
    
    body('password')
      .isLength({ min: 8, max: 128 })
      .withMessage('Senha deve ter entre 8 e 128 caracteres')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
      .withMessage('Senha deve conter: 1 minúscula, 1 maiúscula, 1 número e 1 caractere especial'),
    
    body('name')
      .isLength({ min: 2, max: 100 })
      .withMessage('Nome deve ter entre 2 e 100 caracteres')
      .matches(/^[a-zA-ZÀ-ÿ\s]+$/)
      .withMessage('Nome deve conter apenas letras e espaços'),
    
    validate
  ]
};

/**
 * Validações para funcionários
 */
const employeeValidation = {
  create: [
    body('name')
      .isLength({ min: 2, max: 100 })
      .withMessage('Nome deve ter entre 2 e 100 caracteres')
      .matches(/^[a-zA-ZÀ-ÿ\s]+$/)
      .withMessage('Nome deve conter apenas letras e espaços'),
    
    body('matricula')
      .isLength({ min: 1, max: 50 })
      .withMessage('Matrícula deve ter entre 1 e 50 caracteres')
      .matches(/^[a-zA-Z0-9\-_]+$/)
      .withMessage('Matrícula deve conter apenas letras, números, hífens e underscores'),
    
    body('setor')
      .optional({ checkFalsy: true })
      .isLength({ min: 2, max: 100 })
      .withMessage('Setor deve ter entre 2 e 100 caracteres')
      .matches(/^[a-zA-ZÀ-ÿ0-9\s\-_]+$/)
      .withMessage('Setor contém caracteres inválidos'),

    body('sectorId')
      .optional()
      .isUUID()
      .withMessage('ID do setor deve ser um UUID válido'),
    
    body('funcao')
      .optional({ checkFalsy: true })
      .isLength({ min: 2, max: 100 })
      .withMessage('Função deve ter entre 2 e 100 caracteres')
      .matches(/^[a-zA-ZÀ-ÿ0-9\s\-_]+$/)
      .withMessage('Função contém caracteres inválidos'),

    body('functionId')
      .optional()
      .isUUID()
      .withMessage('ID da função deve ser um UUID válido'),
    
    body('admissao')
      .optional()
      .isISO8601()
      .withMessage('Data de admissão deve ser uma data válida'),
    
    body('status')
      .optional()
      .isIn(['ativo', 'afastado', 'desligado'])
      .withMessage('Status deve ser: ativo, afastado ou desligado'),
    
    body('unitId')
      .optional()
      .isUUID()
      .withMessage('ID da unidade deve ser um UUID válido'),

    body('cpf')
      .optional({ checkFalsy: true })
      .isLength({ min: 11, max: 14 })
      .withMessage('CPF deve ter entre 11 e 14 caracteres')
      .matches(/^[0-9.-]+$/)
      .withMessage('CPF deve conter apenas números, pontos e hífens'),

    body('phone')
      .notEmpty()
      .withMessage('WhatsApp é obrigatório'),
      // .isMobilePhone('any')
      // .withMessage('WhatsApp deve ter formato válido'),

    validate
  ],

  update: [
    param('id')
      .isUUID()
      .withMessage('ID do funcionário deve ser um UUID válido'),
    
    body('name')
      .optional()
      .isLength({ min: 2, max: 100 })
      .withMessage('Nome deve ter entre 2 e 100 caracteres')
      .matches(/^[a-zA-ZÀ-ÿ\s]+$/)
      .withMessage('Nome deve conter apenas letras e espaços'),
    
    body('matricula')
      .optional()
      .isLength({ min: 1, max: 50 })
      .withMessage('Matrícula deve ter entre 1 e 50 caracteres')
      .matches(/^[a-zA-Z0-9\-_]+$/)
      .withMessage('Matrícula deve conter apenas letras, números, hífens e underscores'),
    
    body('setor')
      .optional()
      .isLength({ min: 2, max: 100 })
      .withMessage('Setor deve ter entre 2 e 100 caracteres'),
    
    body('funcao')
      .optional()
      .isLength({ min: 2, max: 100 })
      .withMessage('Função deve ter entre 2 e 100 caracteres'),
    
    body('admissao')
      .optional()
      .isISO8601()
      .withMessage('Data de admissão deve ser uma data válida'),
    
    body('status')
      .optional()
      .isIn(['ativo', 'afastado', 'desligado'])
      .withMessage('Status deve ser: ativo, afastado ou desligado'),

    body('cpf')
      .optional({ checkFalsy: true })
      .isLength({ min: 11, max: 14 })
      .withMessage('CPF deve ter entre 11 e 14 caracteres')
      .matches(/^[0-9.-]+$/)
      .withMessage('CPF deve conter apenas números, pontos e hífens'),

    body('phone')
      .optional()
      .isMobilePhone('any')
      .withMessage('WhatsApp deve ter formato válido'),

    validate
  ],

  delete: [
    param('id')
      .isUUID()
      .withMessage('ID do funcionário deve ser um UUID válido'),
    
    validate
  ]
};

/**
 * Validações para equipamentos
 */
const equipmentValidation = {
  create: [
    body('ca')
      .isLength({ min: 1, max: 20 })
      .withMessage('C.A. deve ter entre 1 e 20 caracteres')
      .matches(/^[0-9]+$/)
      .withMessage('C.A. deve conter apenas números'),
    
    body('description')
      .isLength({ min: 5, max: 200 })
      .withMessage('Descrição deve ter entre 5 e 200 caracteres'),
    
    body('protectionType')
      .isLength({ min: 5, max: 100 })
      .withMessage('Tipo de proteção deve ter entre 5 e 100 caracteres'),
    
    validate
  ],

  update: [
    param('id')
      .isUUID()
      .withMessage('ID do equipamento deve ser um UUID válido'),
    
    body('ca')
      .optional()
      .isLength({ min: 1, max: 20 })
      .withMessage('C.A. deve ter entre 1 e 20 caracteres')
      .matches(/^[0-9]+$/)
      .withMessage('C.A. deve conter apenas números'),
    
    body('description')
      .optional()
      .isLength({ min: 5, max: 200 })
      .withMessage('Descrição deve ter entre 5 e 200 caracteres'),
    
    body('protectionType')
      .optional()
      .isLength({ min: 5, max: 100 })
      .withMessage('Tipo de proteção deve ter entre 5 e 100 caracteres'),
    
    validate
  ]
};

/**
 * Validações para entregas de EPI
 */
const epiDeliveryValidation = {
  create: [
    body('employeeId')
      .isUUID()
      .withMessage('ID do funcionário deve ser um UUID válido'),

    body('equipmentId')
      .isUUID()
      .withMessage('ID do equipamento deve ser um UUID válido'),

    body('quantity')
      .isInt({ min: 1, max: 100 })
      .withMessage('Quantidade deve ser um número entre 1 e 100'),

    body('deliveryDate')
      .optional({ nullable: true, checkFalsy: true })
      .isISO8601()
      .withMessage('Data de entrega deve ser uma data válida'),

    body('nextReplacement')
      .optional({ nullable: true, checkFalsy: true })
      .isISO8601()
      .withMessage('Data da próxima reposição deve ser uma data válida'),

    body('returnDate')
      .optional({ nullable: true, checkFalsy: true })
      .isISO8601()
      .withMessage('Data de devolução deve ser uma data válida'),

    body('expirationDate')
      .optional({ nullable: true, checkFalsy: true })
      .isISO8601()
      .withMessage('Data de validade deve ser uma data válida'),

    body('signature')
      .optional({ nullable: true, checkFalsy: true })
      .isString()
      .withMessage('Assinatura deve ser uma string válida'),

    body('deliveryType')
      .isIn(['entrega', 'devolucao', 'troca'])
      .withMessage('Tipo de entrega deve ser: entrega, devolucao ou troca'),

    body('registeredBy')
      .optional()
      .isUUID()
      .withMessage('ID do usuário que registrou deve ser um UUID válido'),

    body('status')
      .optional()
      .isIn(['pendente', 'resolvido', 'cancelado'])
      .withMessage('Status deve ser: pendente, resolvido ou cancelado'),

    validate
  ]
};

/**
 * Validações para unidades
 */
const unitValidation = {
  create: [
    body('name')
      .isLength({ min: 2, max: 100 })
      .withMessage('Nome deve ter entre 2 e 100 caracteres'),
    
    body('cnpj')
      .custom((value) => {
        if (!value) return false;

        // Remove todos os caracteres não numéricos
        const cleanCNPJ = value.toString().replace(/\D/g, '');

        // Deve ter exatamente 14 dígitos
        if (cleanCNPJ.length !== 14) {
          throw new Error('CNPJ deve ter 14 dígitos');
        }

        // Verifica se não são todos os dígitos iguais
        if (/^(\d)\1{13}$/.test(cleanCNPJ)) {
          throw new Error('CNPJ não pode ter todos os dígitos iguais');
        }

        return true;
      })
      .withMessage('CNPJ deve ter formato válido (14 dígitos) - aceita com ou sem formatação'),
    
    body('address')
      .optional()
      .isLength({ max: 255 })
      .withMessage('Endereço deve ter no máximo 255 caracteres'),
    
    body('phone')
      .optional()
      .matches(/^\(\d{2}\)\s\d{4,5}\-\d{4}$/)
      .withMessage('Telefone deve ter formato válido (XX) XXXXX-XXXX'),
    
    body('email')
      .optional()
      .isEmail()
      .withMessage('Email deve ter formato válido')
      .normalizeEmail(),
    
    validate
  ]
};

/**
 * Validações para funções
 */
const functionValidation = {
  create: [
    body('name')
      .isLength({ min: 2, max: 100 })
      .withMessage('Nome da função deve ter entre 2 e 100 caracteres')
      .matches(/^[a-zA-ZÀ-ÿ0-9\s\-_]+$/)
      .withMessage('Nome da função contém caracteres inválidos'),

    body('description')
      .optional()
      .isLength({ max: 1000 })
      .withMessage('Descrição deve ter no máximo 1000 caracteres'),

    body('riskLevel')
      .optional()
      .isIn(['baixo', 'médio', 'alto'])
      .withMessage('Nível de risco deve ser: baixo, médio ou alto'),

    validate
  ],

  update: [
    param('id')
      .isUUID()
      .withMessage('ID da função deve ser um UUID válido'),

    body('name')
      .optional()
      .isLength({ min: 2, max: 100 })
      .withMessage('Nome da função deve ter entre 2 e 100 caracteres')
      .matches(/^[a-zA-ZÀ-ÿ0-9\s\-_]+$/)
      .withMessage('Nome da função contém caracteres inválidos'),

    body('description')
      .optional()
      .isLength({ max: 1000 })
      .withMessage('Descrição deve ter no máximo 1000 caracteres'),

    body('riskLevel')
      .optional()
      .isIn(['baixo', 'médio', 'alto'])
      .withMessage('Nível de risco deve ser: baixo, médio ou alto'),

    body('isActive')
      .optional()
      .isBoolean()
      .withMessage('Status ativo deve ser verdadeiro ou falso'),

    validate
  ],

  linkEquipment: [
    // Validação customizada completa (sem express-validator)
    (req, res, next) => {


      const errors = [];
      const { equipmentId, equipmentIds, mandatory, priority, notes } = req.body;
      const { id } = req.params;

      // Validar ID da função
      if (!id || !id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)) {
        errors.push({
          field: 'id',
          message: 'ID da função deve ser um UUID válido'
        });
      }

      // Verificar se pelo menos um campo foi fornecido
      if (!equipmentId && (!equipmentIds || !Array.isArray(equipmentIds) || equipmentIds.length === 0)) {
        errors.push({
          field: 'equipment',
          message: 'Pelo menos um EPI deve ser selecionado'
        });
      }

      // Verificar se ambos os campos foram fornecidos
      if (equipmentId && equipmentIds && Array.isArray(equipmentIds) && equipmentIds.length > 0) {
        errors.push({
          field: 'equipment',
          message: 'Forneça apenas equipmentId OU equipmentIds, não ambos'
        });
      }

      // Validar equipmentId se fornecido
      if (equipmentId && !equipmentId.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)) {
        errors.push({
          field: 'equipmentId',
          message: 'ID do equipamento deve ser um UUID válido'
        });
      }

      // Validar equipmentIds se fornecido
      if (equipmentIds) {
        if (!Array.isArray(equipmentIds)) {
          errors.push({
            field: 'equipmentIds',
            message: 'Lista de EPIs deve ser um array'
          });
        } else if (equipmentIds.length === 0) {
          errors.push({
            field: 'equipmentIds',
            message: 'Lista de EPIs não pode estar vazia'
          });
        } else if (equipmentIds.length > 50) {
          errors.push({
            field: 'equipmentIds',
            message: 'Lista de EPIs deve conter no máximo 50 itens'
          });
        } else {
          for (let i = 0; i < equipmentIds.length; i++) {
            const id = equipmentIds[i];
            if (!id || !id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)) {
              errors.push({
                field: `equipmentIds[${i}]`,
                message: 'Cada ID de equipamento deve ser um UUID válido'
              });
            }
          }
        }
      }

      // Validar mandatory se fornecido
      if (mandatory !== undefined && typeof mandatory !== 'boolean') {
        errors.push({
          field: 'mandatory',
          message: 'Campo obrigatório deve ser verdadeiro ou falso'
        });
      }

      // Validar priority se fornecido
      if (priority !== undefined && (!Number.isInteger(priority) || priority < 1 || priority > 5)) {
        errors.push({
          field: 'priority',
          message: 'Prioridade deve ser um número entre 1 e 5'
        });
      }

      // Validar notes se fornecido
      if (notes !== undefined && notes !== null) {
        if (typeof notes !== 'string' || notes.length > 500) {
          errors.push({
            field: 'notes',
            message: 'Observações devem ter no máximo 500 caracteres'
          });
        }
      }

      if (errors.length > 0) {

        return res.status(400).json({
          success: false,
          message: 'Dados de entrada inválidos',
          errors
        });
      }


      next();
    }
  ],

  updateEquipmentConfig: [
    param('id')
      .isUUID()
      .withMessage('ID da função deve ser um UUID válido'),

    param('equipmentId')
      .isUUID()
      .withMessage('ID do equipamento deve ser um UUID válido'),

    body('mandatory')
      .optional()
      .isBoolean()
      .withMessage('Campo obrigatório deve ser verdadeiro ou falso'),

    body('priority')
      .optional()
      .isInt({ min: 1, max: 5 })
      .withMessage('Prioridade deve ser um número entre 1 e 5'),

    body('notes')
      .optional()
      .isLength({ max: 500 })
      .withMessage('Observações devem ter no máximo 500 caracteres'),

    validate
  ]
};

/**
 * Validações para consultas/queries
 */
const queryValidation = {
  pagination: [
    query('page')
      .optional()
      .isInt({ min: 1, max: 1000 })
      .withMessage('Página deve ser um número entre 1 e 1000'),
    
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Limite deve ser um número entre 1 e 100'),
    
    validate
  ],

  search: [
    query('search')
      .optional()
      .isLength({ max: 100 })
      .withMessage('Busca deve ter no máximo 100 caracteres'),
    
    validate
  ],

  dateRange: [
    query('startDate')
      .optional()
      .isISO8601()
      .withMessage('Data inicial deve ser uma data válida'),
    
    query('endDate')
      .optional()
      .isISO8601()
      .withMessage('Data final deve ser uma data válida'),
    
    validate
  ]
};

module.exports = {
  validate,
  sanitizeInput,
  authValidation,
  employeeValidation,
  equipmentValidation,
  epiDeliveryValidation,
  unitValidation,
  functionValidation,
  queryValidation
};
