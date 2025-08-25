const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const bulkImportService = require('../services/bulkImportService');
const fileValidationService = require('../services/fileValidationService');
const emailQueueService = require('../services/emailQueueService');
const AuditService = require('../services/auditService');

// Configuração do multer para upload de arquivos
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 1
  },
  fileFilter: (req, file, cb) => {
    console.log('🔍 FileFilter - Arquivo recebido:', {
      originalname: file.originalname,
      mimetype: file.mimetype,
      fieldname: file.fieldname,
      encoding: file.encoding
    });

    const allowedTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/octet-stream' // Adicionar para casos onde mimetype não é detectado
    ];

    console.log('📋 Tipos permitidos:', allowedTypes);
    console.log('🎯 Mimetype recebido:', file.mimetype);
    console.log('✅ Permitido?', allowedTypes.includes(file.mimetype));

    if (allowedTypes.includes(file.mimetype)) {
      console.log('✅ Arquivo aceito pelo fileFilter');
      cb(null, true);
    } else {
      console.log('❌ Arquivo rejeitado pelo fileFilter');
      cb(new Error(`Tipo de arquivo não permitido: ${file.mimetype}. Use apenas CSV ou XLSX.`), false);
    }
  }
}).single('file');

/**
 * Upload e validação inicial do arquivo
 */
const uploadFile = async (req, res) => {
  console.log('🚀 INÍCIO - uploadFile chamado');

  try {
    console.log('🔍 Iniciando upload de arquivo para importação em massa...');
    console.log('👤 Usuário completo:', {
      id: req.user?.id,
      email: req.user?.email,
      type: req.user?.type,
      companyId: req.user?.companyId,
      unitId: req.user?.unitId,
      Company: req.user?.Company ? {
        id: req.user.Company.id,
        name: req.user.Company.name
      } : 'Não encontrada'
    });

    console.log('🔍 Headers da requisição:', req.headers);
    console.log('🔍 Body da requisição:', req.body);

    // Validação crítica: verificar se usuário tem companyId
    if (!req.user?.companyId) {
      console.error('❌ ERRO CRÍTICO: Usuário sem companyId');
      return res.status(400).json({
        success: false,
        message: 'Usuário não está associado a uma empresa. Entre em contato com o administrador.'
      });
    }

    console.log('🔄 Chamando multer upload...');

    upload(req, res, async (err) => {
      console.log('📥 Multer callback executado');
      if (err) {
        console.error('❌ Erro no multer:', err.message);
        return res.status(400).json({
          success: false,
          message: err.message
        });
      }

      if (!req.file) {
        console.log('❌ Nenhum arquivo foi enviado');
        return res.status(400).json({
          success: false,
          message: 'Nenhum arquivo foi enviado'
        });
      }

      console.log('📁 Arquivo recebido:', req.file.originalname, 'Tamanho:', req.file.size, 'Tipo:', req.file.mimetype);

      // Gerar ID único para esta importação
      const uploadId = uuidv4();

      // Obter unidade de destino (do body ou do usuário)
      const targetUnitId = req.body.unitId || req.user.unitId;
      console.log('🎯 Unidade de destino:', targetUnitId);

      if (!targetUnitId) {
        console.log('❌ Unidade de destino não fornecida');
        return res.status(400).json({
          success: false,
          message: 'Unidade de destino é obrigatória'
        });
      }

      // VALIDAÇÃO CRÍTICA: Verificar se a unidade pertence à empresa do usuário
      const { Unit } = require('../models');
      const targetUnit = await Unit.findOne({
        where: {
          id: targetUnitId,
          CompanyId: req.user.companyId
        }
      });

      if (!targetUnit) {
        console.log('❌ Unidade não pertence à empresa do usuário');
        return res.status(403).json({
          success: false,
          message: 'Você não tem permissão para importar colaboradores nesta unidade'
        });
      }

      console.log('✅ Unidade validada:', targetUnit.name);

      // Validação simplificada e robusta
      console.log('🔍 Validação simplificada do arquivo...');

      // Validações básicas apenas
      if (req.file.size > 10 * 1024 * 1024) {
        return res.status(400).json({
          success: false,
          message: 'Arquivo muito grande. Máximo 10MB.'
        });
      }

      const allowedTypes = [
        'text/csv',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/octet-stream' // Para casos onde o MIME type não é detectado corretamente
      ];

      // Verificar também a extensão do arquivo
      const fileName = req.file.originalname.toLowerCase();
      const allowedExtensions = ['.csv', '.xls', '.xlsx'];
      const hasValidExtension = allowedExtensions.some(ext => fileName.endsWith(ext));



      if (!allowedTypes.includes(req.file.mimetype) && !hasValidExtension) {
        return res.status(400).json({
          success: false,
          message: `Tipo de arquivo não permitido: ${req.file.mimetype}. Use CSV ou XLSX.`
        });
      }

      console.log('✅ Arquivo válido');

      // Processamento simplificado
      console.log('🔄 Processando arquivo...');

      let processResult;
      try {
        console.log('🔄 Iniciando processamento do arquivo...');
        console.log('📁 Detalhes do arquivo:', {
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
          encoding: req.file.encoding,
          fieldname: req.file.fieldname
        });

        processResult = await bulkImportService.processFile(
          req.file,
          req.user,
          uploadId,
          targetUnitId
        );

        console.log('✅ Arquivo processado com sucesso');

        // Log da operação de sucesso
        await AuditService.log({
          user: req.user,
          action: 'EMPLOYEE_BULK_IMPORT',
          resourceType: 'EMPLOYEE',
          description: `Upload de arquivo para importação em massa: ${req.file.originalname}`,
          newValues: {
            uploadId,
            fileName: req.file.originalname,
            fileSize: req.file.size,
            totalRecords: processResult.summary.totalRecords,
            validRecords: processResult.summary.validRecords,
            invalidRecords: processResult.summary.invalidRecords
          },
          req: req,
          success: true
        });

        res.json({
          success: true,
          uploadId,
          summary: processResult.summary,
          validationReport: processResult.validationReport,
          message: 'Arquivo processado com sucesso'
        });

      } catch (processError) {
        console.error('❌ Erro no processamento:', processError.message);

        // Log da operação de erro
        await AuditService.log({
          user: req.user,
          action: 'EMPLOYEE_BULK_IMPORT',
          resourceType: 'EMPLOYEE',
          description: `Erro no upload de arquivo para importação em massa: ${req.file.originalname}`,
          newValues: {
            uploadId,
            fileName: req.file.originalname,
            fileSize: req.file.size,
            error: processError.message
          },
          req: req,
          success: false,
          errorMessage: processError.message
        });

        return res.status(400).json({
          success: false,
          message: `Erro no processamento: ${processError.message}`
        });
      }
    });
  } catch (error) {
    console.error('❌ ERRO CRÍTICO no uploadFile:', error);
    console.error('❌ Stack trace:', error.stack);
    console.error('❌ Erro completo:', JSON.stringify(error, Object.getOwnPropertyNames(error)));

    try {
      res.status(500).json({
        success: false,
        message: 'Erro interno do servidor',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
    } catch (responseError) {
      console.error('❌ Erro ao enviar resposta:', responseError);
    }
  }
};

/**
 * Validação detalhada dos dados
 */
const validateData = async (req, res) => {
  try {
    const { uploadId } = req.body;

    if (!uploadId) {
      return res.status(400).json({
        success: false,
        message: 'ID de upload é obrigatório'
      });
    }

    // Buscar dados temporários
    const validationResult = await bulkImportService.getValidationResult(uploadId, req.user);

    if (!validationResult) {
      return res.status(404).json({
        success: false,
        message: 'Dados de validação não encontrados'
      });
    }

    res.json({
      success: true,
      validationResult
    });
  } catch (error) {
    console.error('Erro na validação:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Confirmação e execução da importação
 */
const confirmImport = async (req, res) => {
  try {
    const { uploadId, sendEmails = true } = req.body;

    if (!uploadId) {
      return res.status(400).json({
        success: false,
        message: 'ID de upload é obrigatório'
      });
    }

    // Iniciar processo de importação
    const importId = uuidv4();
    
    // Executar importação em background
    bulkImportService.executeImport(uploadId, importId, req.user, sendEmails)
      .then(async (result) => {
        // Log de sucesso
        await AuditService.log({
          user: req.user,
          action: 'EMPLOYEE_BULK_IMPORT',
          resourceType: 'EMPLOYEE',
          description: `Importação em massa concluída com sucesso: ${result.recordsSuccess} colaboradores`,
          newValues: {
            importId,
            uploadId,
            recordsProcessed: result.recordsProcessed,
            recordsSuccess: result.recordsSuccess,
            recordsError: result.recordsError,
            processingTime: result.processingTime
          },
          req,
          success: true
        });
      })
      .catch(async (error) => {
        // Log de erro
        await AuditService.log({
          user: req.user,
          action: 'EMPLOYEE_BULK_IMPORT',
          resourceType: 'EMPLOYEE',
          description: `Erro na importação em massa: ${error.message}`,
          newValues: {
            importId,
            uploadId,
            error: error.message
          },
          req,
          success: false,
          errorMessage: error.message
        });
      });

    res.json({
      success: true,
      importId,
      message: 'Importação iniciada com sucesso',
      estimatedTime: '00:03:00'
    });
  } catch (error) {
    console.error('Erro na confirmação:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Status do processamento
 */
const getImportStatus = async (req, res) => {
  try {
    const { importId } = req.params;

    const status = await bulkImportService.getImportStatus(importId, req.user);

    if (!status) {
      return res.status(404).json({
        success: false,
        message: 'Status de importação não encontrado'
      });
    }

    res.json({
      success: true,
      status
    });
  } catch (error) {
    console.error('Erro ao buscar status:', error);
    res.status(500).json({
      success: false,
      message: 'Erro interno do servidor'
    });
  }
};

/**
 * Download do template
 */
const downloadTemplate = async (req, res) => {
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
        message: 'Template não encontrado'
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
      message: 'Erro interno do servidor'
    });
  }
};

module.exports = {
  uploadFile,
  validateData,
  confirmImport,
  getImportStatus,
  downloadTemplate
};
