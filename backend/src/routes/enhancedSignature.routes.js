const express = require('express');
const { body, param, query } = require('express-validator');
const enhancedSignatureController = require('../controllers/enhancedSignature.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = express.Router();

// Aplicar middleware de autenticação em todas as rotas
router.use(authenticate);

/**
 * POST /enhanced-signatures
 * Criar nova assinatura avançada
 */
router.post(
  '/',
  [
    body('documentId')
      .isUUID()
      .withMessage('documentId deve ser um UUID válido'),
    body('employeeId')
      .isUUID()
      .withMessage('employeeId deve ser um UUID válido'),
    body('signatureImage')
      .notEmpty()
      .withMessage('signatureImage é obrigatória')
      .isLength({ min: 100 })
      .withMessage('signatureImage deve ter pelo menos 100 caracteres'),
    body('signatureType')
      .optional()
      .isIn(['delivery', 'return', 'training', 'incident'])
      .withMessage('signatureType deve ser: delivery, return, training ou incident'),
    body('geolocationData')
      .optional()
      .isObject()
      .withMessage('geolocationData deve ser um objeto'),
    body('geolocationData.latitude')
      .optional()
      .isFloat({ min: -90, max: 90 })
      .withMessage('latitude deve estar entre -90 e 90'),
    body('geolocationData.longitude')
      .optional()
      .isFloat({ min: -180, max: 180 })
      .withMessage('longitude deve estar entre -180 e 180'),
    body('geolocationData.accuracy')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('accuracy deve ser um número positivo'),
    body('deviceData')
      .optional()
      .isObject()
      .withMessage('deviceData deve ser um objeto'),
    body('applicationData')
      .optional()
      .isObject()
      .withMessage('applicationData deve ser um objeto'),
    body('workLocation')
      .optional()
      .isObject()
      .withMessage('workLocation deve ser um objeto'),
    body('workLocation.latitude')
      .optional()
      .isFloat({ min: -90, max: 90 })
      .withMessage('workLocation.latitude deve estar entre -90 e 90'),
    body('workLocation.longitude')
      .optional()
      .isFloat({ min: -180, max: 180 })
      .withMessage('workLocation.longitude deve estar entre -180 e 180')
  ],
  validate,
  enhancedSignatureController.createEnhancedSignature
);

/**
 * GET /enhanced-signatures/all
 * Listar todas as assinaturas do sistema
 */
router.get(
  '/all',
  [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('page deve ser um número inteiro positivo'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('limit deve ser um número entre 1 e 100'),
    query('status')
      .optional()
      .isIn(['verified', 'suspicious', 'tampered'])
      .withMessage('status deve ser: verified, suspicious ou tampered'),
    query('employeeName')
      .optional()
      .isString()
      .withMessage('employeeName deve ser uma string'),
    query('dateFrom')
      .optional()
      .isISO8601()
      .withMessage('dateFrom deve ser uma data válida'),
    query('dateTo')
      .optional()
      .isISO8601()
      .withMessage('dateTo deve ser uma data válida'),
    query('confidenceMin')
      .optional()
      .isInt({ min: 0, max: 100 })
      .withMessage('confidenceMin deve ser um número entre 0 e 100'),
    query('hasLocation')
      .optional()
      .isBoolean()
      .withMessage('hasLocation deve ser true ou false'),
    query('unitId')
      .optional()
      .isUUID()
      .withMessage('unitId deve ser um UUID válido')
  ],
  validate,
  enhancedSignatureController.getAllSignatures
);

/**
 * GET /enhanced-signatures/stats
 * Estatísticas de assinaturas
 */
router.get(
  '/stats',
  [
    query('period')
      .optional()
      .isInt({ min: 1, max: 365 })
      .withMessage('period deve ser um número entre 1 e 365 dias'),
    query('unitId')
      .optional()
      .isUUID()
      .withMessage('unitId deve ser um UUID válido')
  ],
  validate,
  enhancedSignatureController.getSignatureStats
);

/**
 * GET /enhanced-signatures/document/:documentId
 * Listar assinaturas de um documento
 */
router.get(
  '/document/:documentId',
  [
    param('documentId')
      .isUUID()
      .withMessage('documentId deve ser um UUID válido')
  ],
  validate,
  enhancedSignatureController.getDocumentSignatures
);

/**
 * GET /enhanced-signatures/employee/:employeeId
 * Listar assinaturas de um funcionário
 */
router.get(
  '/employee/:employeeId',
  [
    param('employeeId')
      .isUUID()
      .withMessage('employeeId deve ser um UUID válido'),
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('page deve ser um número inteiro positivo'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('limit deve ser um número entre 1 e 100')
  ],
  validate,
  enhancedSignatureController.getEmployeeSignatures
);

/**
 * GET /enhanced-signatures/:id
 * Buscar assinatura por ID
 */
router.get(
  '/:id',
  [
    param('id')
      .isUUID()
      .withMessage('ID deve ser um UUID válido')
  ],
  validate,
  enhancedSignatureController.getEnhancedSignatureById
);

/**
 * POST /enhanced-signatures/:id/verify
 * Verificar integridade de uma assinatura
 */
router.post(
  '/:id/verify',
  [
    param('id')
      .isUUID()
      .withMessage('ID deve ser um UUID válido')
  ],
  validate,
  enhancedSignatureController.verifySignatureIntegrity
);

/**
 * GET /enhanced-signatures/:id/certificate
 * Gerar certificado de autenticidade
 */
router.get(
  '/:id/certificate',
  [
    param('id')
      .isUUID()
      .withMessage('ID deve ser um UUID válido')
  ],
  validate,
  enhancedSignatureController.generateAuthenticityBadge
);

/**
 * GET /enhanced-signatures/:id/download
 * Download do PDF de certificado de assinatura
 */
router.get(
  '/:id/download',
  [
    param('id')
      .notEmpty()
      .withMessage('ID é obrigatório')
  ],
  validate,
  enhancedSignatureController.downloadSignaturePDF
);

/**
 * GET /enhanced-signatures/employee/:employeeId/download
 * Download do relatório consolidado de assinaturas do funcionário
 */
router.get(
  '/employee/:employeeId/download',
  [
    param('employeeId')
      .isUUID()
      .withMessage('ID do funcionário deve ser um UUID válido')
  ],
  validate,
  enhancedSignatureController.downloadEmployeeReport
);

/**
 * POST /enhanced-signatures/batch-verify
 * Verificação em lote de assinaturas
 */
router.post(
  '/batch-verify',
  [
    body('signatureIds')
      .isArray({ min: 1, max: 50 })
      .withMessage('signatureIds deve ser um array com 1 a 50 elementos'),
    body('signatureIds.*')
      .isUUID()
      .withMessage('Cada signatureId deve ser um UUID válido')
  ],
  validate,
  async (req, res, next) => {
    try {
      const { signatureIds } = req.body;
      const results = [];

      console.log(`🔍 Verificação em lote de ${signatureIds.length} assinaturas`);

      for (const signatureId of signatureIds) {
        try {
          // Simular chamada para verificação individual
          req.params.id = signatureId;
          
          // Buscar assinatura
          const { EnhancedSignature } = require('../models');
          const signature = await EnhancedSignature.findByPk(signatureId);
          
          if (!signature) {
            results.push({
              signature_id: signatureId,
              status: 'not_found',
              error: 'Assinatura não encontrada'
            });
            continue;
          }

          // Executar verificação
          const IntegrityService = require('../services/integrityService');
          const verificationResult = await IntegrityService.verifySignatureIntegrity({
            id: signature.id,
            integrityData: signature.integrityData,
            documentData: {},
            signatureImage: signature.signatureImage,
            timestampData: signature.timestampData,
            geolocationData: signature.geolocationData,
            contextMetadata: signature.contextMetadata
          });

          results.push({
            signature_id: signatureId,
            status: verificationResult.overall_status,
            confidence_score: verificationResult.confidence_score || 0,
            issues_count: verificationResult.issues?.length || 0
          });

        } catch (error) {
          console.error(`❌ Erro na verificação de ${signatureId}:`, error);
          results.push({
            signature_id: signatureId,
            status: 'error',
            error: error.message
          });
        }
      }

      // Estatísticas do lote
      const stats = {
        total: results.length,
        verified: results.filter(r => r.status === 'verified').length,
        tampered: results.filter(r => r.status === 'tampered').length,
        suspicious: results.filter(r => r.status === 'suspicious').length,
        errors: results.filter(r => r.status === 'error' || r.status === 'not_found').length
      };

      res.json({
        success: true,
        data: {
          results: results,
          statistics: stats,
          verification_timestamp: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('❌ Erro na verificação em lote:', error);
      next(error);
    }
  }
);

module.exports = router;
