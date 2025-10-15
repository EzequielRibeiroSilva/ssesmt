const documentValidationService = require('../services/documentValidationService');

/**
 * Validar documento por código público
 * @route GET /api/public/validate/:codigo
 * @access Public
 */
const validateDocument = async (req, res) => {
  try {
    const { codigo } = req.params;

    // Log de auditoria para validação pública
    console.log('🔍 [PUBLIC VALIDATION] Validação pública solicitada:', {
      codigo: codigo.substring(0, 8) + '...',
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString()
    });

    if (!codigo) {
      return res.status(400).json({
        success: false,
        message: 'Código de validação é obrigatório'
      });
    }

    // Validar formato do código (deve ser UUID ou hash)
    const isValidFormat = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$|^[a-f0-9]{64}$/i.test(codigo);
    
    if (!isValidFormat) {
      console.log('⚠️ [PUBLIC VALIDATION] Código com formato inválido:', codigo.substring(0, 8) + '...');
      return res.status(400).json({
        success: false,
        message: 'Formato de código inválido'
      });
    }

    // Validar documento
    const validationResult = await documentValidationService.validateDocument(codigo);

    if (validationResult.valid) {
      console.log('✅ [PUBLIC VALIDATION] Documento válido encontrado:', {
        documentId: validationResult.document.id,
        documentType: validationResult.document.type,
        employeeName: validationResult.document.employee.name,
        ageInDays: validationResult.document.ageInDays
      });

      // Retornar apenas dados públicos (sem informações sensíveis)
      res.json({
        success: true,
        message: 'Documento válido e verificado',
        data: {
          valid: true,
          document: {
            type: validationResult.document.type,
            fileName: validationResult.document.fileName,
            createdAt: validationResult.document.createdAt,
            ageInDays: validationResult.document.ageInDays,
            employee: {
              name: validationResult.document.employee.name,
              matricula: validationResult.document.employee.matricula
            },
            company: {
              name: validationResult.document.company.name
            },
            verification: {
              status: 'VÁLIDO',
              message: 'Documento autêntico e íntegro',
              verifiedAt: new Date().toISOString()
            }
          }
        }
      });
    } else {
      console.log('❌ [PUBLIC VALIDATION] Documento inválido ou não encontrado:', {
        codigo: codigo.substring(0, 8) + '...',
        reason: validationResult.code || 'UNKNOWN'
      });

      res.status(404).json({
        success: false,
        message: validationResult.message || 'Documento não encontrado',
        data: {
          valid: false,
          verification: {
            status: 'INVÁLIDO',
            message: validationResult.message || 'Código de validação não encontrado',
            verifiedAt: new Date().toISOString()
          }
        }
      });
    }

  } catch (error) {
    console.error('❌ [PUBLIC VALIDATION] Erro na validação pública:', error);
    
    res.status(500).json({
      success: false,
      message: 'Erro interno na validação do documento',
      data: {
        valid: false,
        verification: {
          status: 'ERRO',
          message: 'Erro interno do servidor',
          verifiedAt: new Date().toISOString()
        }
      }
    });
  }
};

module.exports = {
  validateDocument
};
