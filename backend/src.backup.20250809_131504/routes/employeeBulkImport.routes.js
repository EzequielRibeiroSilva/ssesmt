/**
 * Rotas para importação em massa de colaboradores
 */

const express = require('express');
const router = express.Router();
const employeeBulkImportController = require('../controllers/employeeBulkImport.controller');
const { authenticate } = require('../middleware/auth');
const { auditMiddleware } = require('../middleware/auditMiddleware');
const { apiLimiter, criticalLimiter } = require('../middleware/rateLimiting');
const { sanitizeInput } = require('../middleware/validation');
const path = require('path');
const fs = require('fs');

// Middleware de validação específico para importação em massa
const validateBulkImportUser = (req, res, next) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: 'Usuário não autenticado'
      });
    }

    // CORREÇÃO DEFINITIVA: Verificar o campo 'type' correto
    // REGRA: common e master podem importar, auxiliar NÃO pode
    const allowedUserTypes = ['common', 'master'];

    if (!allowedUserTypes.includes(req.user.type)) {
      return res.status(403).json({
        success: false,
        message: `Usuários do tipo '${req.user.type}' não têm permissão para importação em massa. Apenas usuários 'common' e 'master' podem realizar esta ação.`
      });
    }

    next();
  } catch (error) {
    console.error('Erro na validação do usuário:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno na validação do usuário'
    });
  }
};

/**
 * @route GET /api/employees/bulk-import/template
 * @desc Download do template para importação
 * @access Private
 */
router.get('/template', authenticate, apiLimiter, (req, res) => {
  try {
    const { format = 'xlsx' } = req.query;

    let templatePath;
    let contentType;
    let fileName;

    if (format === 'csv') {
      templatePath = path.join(__dirname, '../../../templates/template_importacao_colaboradores.csv');
      contentType = 'text/csv';
      fileName = 'template_importacao_colaboradores.csv';
    } else {
      templatePath = path.join(__dirname, '../../../templates/template_importacao_colaboradores_vazio.xlsx');
      contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      fileName = 'template_importacao_colaboradores.xlsx';
    }

    if (!fs.existsSync(templatePath)) {
      return res.status(404).json({
        success: false,
        message: 'Template não encontrado',
        path: templatePath
      });
    }

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

    const fileStream = fs.createReadStream(templatePath);
    fileStream.pipe(res);
  } catch (error) {
    console.error('Erro no download do template:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor',
      error: error.message
    });
  }
});

/**
 * @route POST /api/employees/bulk-import/upload
 * @desc Upload e validação inicial do arquivo
 * @access Private
 */
// Rota de upload com debug extremo
router.post('/upload',
  (req, res, next) => {
    console.log('🚀 ROTA /upload chamada');
    console.log('📋 Headers:', req.headers);
    console.log('📋 Method:', req.method);
    console.log('📋 URL:', req.url);
    next();
  },
  authenticate,
  (req, res, next) => {
    console.log('🔐 Após authenticate - Usuário:', req.user?.email);
    next();
  },
  validateBulkImportUser,
  (req, res, next) => {
    console.log('✅ Após validateBulkImportUser');
    next();
  },
  (req, res, next) => {
    console.log('🔍 Middleware debug - Usuário autenticado:', {
      id: req.user?.id,
      email: req.user?.email,
      type: req.user?.type,
      companyId: req.user?.companyId
    });
    next();
  },
  employeeBulkImportController.uploadFile
);

/**
 * @route POST /api/employees/bulk-import/validate
 * @desc Validação detalhada dos dados
 * @access Private
 */
router.post('/validate',
  authenticate,
  validateBulkImportUser,
  apiLimiter,
  sanitizeInput,
  employeeBulkImportController.validateData
);

/**
 * @route POST /api/employees/bulk-import/confirm
 * @desc Confirmação e execução da importação
 * @access Private
 */
router.post('/confirm',
  authenticate,
  validateBulkImportUser,
  criticalLimiter,
  sanitizeInput,
  auditMiddleware('EMPLOYEE_BULK_IMPORT', 'EMPLOYEE'),
  employeeBulkImportController.confirmImport
);

/**
 * @route GET /api/employees/bulk-import/status/:importId
 * @desc Status do processamento da importação
 * @access Private
 */
router.get('/status/:importId',
  authenticate,
  validateBulkImportUser,
  apiLimiter,
  employeeBulkImportController.getImportStatus
);

/**
 * @route GET /api/employees/bulk-import/status
 * @desc Status geral da funcionalidade
 * @access Private
 */
router.get('/status',
  authenticate,
  apiLimiter,
  (req, res) => {
    res.json({
      success: true,
      message: 'Funcionalidade de importação em massa ativa',
      phase: 'FASE 2 - Backend em desenvolvimento',
      features: {
        upload: true,
        validation: true,
        processing: true,
        templates: true
      }
    });
  }
);

/**
 * @route POST /api/employees/bulk-import/test
 * @desc Endpoint de teste simples
 * @access Private
 */
router.post('/test',
  authenticate,
  (req, res) => {
    console.log('🧪 Endpoint de teste chamado');
    console.log('👤 Usuário:', req.user?.email);
    res.json({
      success: true,
      message: 'Endpoint de teste funcionando',
      user: {
        id: req.user?.id,
        email: req.user?.email,
        type: req.user?.type,
        companyId: req.user?.companyId
      }
    });
  }
);

module.exports = router;
