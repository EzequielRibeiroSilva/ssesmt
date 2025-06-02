const { EnhancedSignature, EquipmentDelivery, Employee, User } = require('../models');
const TimestampService = require('../services/timestampService');
const GeolocationService = require('../services/geolocationService');
const IntegrityService = require('../services/integrityService');
const DeviceFingerprintService = require('../services/deviceFingerprintService');

class EnhancedSignatureController {
  /**
   * Cria uma nova assinatura avançada
   */
  async createEnhancedSignature(req, res, next) {
    try {
      console.log('🖋️ === CRIANDO ASSINATURA AVANÇADA ===');
      console.log('Request body:', JSON.stringify(req.body, null, 2));

      const {
        documentId,
        employeeId,
        signatureImage,
        signatureType = 'delivery',
        geolocationData,
        deviceData,
        applicationData,
        workLocation
      } = req.body;

      // Validações básicas
      if (!documentId || !employeeId || !signatureImage) {
        return res.status(400).json({
          success: false,
          message: 'documentId, employeeId e signatureImage são obrigatórios'
        });
      }

      // Verificar se documento existe
      const document = await EquipmentDelivery.findByPk(documentId);
      if (!document) {
        return res.status(404).json({
          success: false,
          message: 'Documento não encontrado'
        });
      }

      // Verificar se funcionário existe
      const employee = await Employee.findByPk(employeeId);
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Funcionário não encontrado'
        });
      }

      console.log('✅ Validações básicas aprovadas');

      // 1. Gerar timestamp robusto
      console.log('🕐 Gerando timestamp...');
      const timestampData = await TimestampService.generateSecureTimestamp();

      // 2. Processar geolocalização
      console.log('📍 Processando geolocalização...');
      let processedGeolocation = null;
      if (geolocationData) {
        processedGeolocation = await GeolocationService.processGeolocation(
          geolocationData,
          workLocation
        );
      }

      // 3. Processar metadados de contexto
      console.log('🔍 Processando metadados de contexto...');
      const contextMetadata = DeviceFingerprintService.processContextMetadata(
        { device: deviceData, application: applicationData },
        req
      );

      // 4. Gerar dados de integridade
      console.log('🔒 Gerando dados de integridade...');
      const signatureData = {
        documentData: {
          employeeId,
          equipmentId: document.EquipmentId,
          deliveryDate: document.deliveryDate,
          quantity: document.quantity,
          deliveryType: document.deliveryType,
          formVersion: '1.0'
        },
        signatureImage,
        timestampData,
        geolocationData: processedGeolocation,
        contextMetadata
      };

      const integrityData = IntegrityService.generateSignatureIntegrity(signatureData);

      // 5. Salvar assinatura no banco
      console.log('💾 Salvando assinatura no banco...');
      const enhancedSignature = await EnhancedSignature.create({
        documentId,
        userId: req.user.id,
        employeeId,
        signatureImage,
        signatureType,
        timestampData,
        geolocationData: processedGeolocation,
        contextMetadata,
        integrityData,
        status: 'verified'
      });

      console.log('✅ Assinatura avançada criada com sucesso:', enhancedSignature.id);

      // Retornar resposta com dados resumidos
      res.status(201).json({
        success: true,
        message: 'Assinatura avançada criada com sucesso',
        data: {
          id: enhancedSignature.id,
          documentId: enhancedSignature.documentId,
          employeeId: enhancedSignature.employeeId,
          signatureType: enhancedSignature.signatureType,
          timestamp: enhancedSignature.timestampUTC,
          coordinates: enhancedSignature.coordinates,
          confidenceScore: enhancedSignature.confidenceScore,
          status: enhancedSignature.status,
          createdAt: enhancedSignature.createdAt
        }
      });

    } catch (error) {
      console.error('❌ Erro ao criar assinatura avançada:', error);
      next(error);
    }
  }

  /**
   * Busca assinatura por ID com todos os detalhes
   */
  async getEnhancedSignatureById(req, res, next) {
    try {
      const { id } = req.params;

      const signature = await EnhancedSignature.findByPk(id, {
        include: [
          { model: EquipmentDelivery, as: 'document' },
          { model: Employee, as: 'employee' },
          { model: User, as: 'user' }
        ]
      });

      if (!signature) {
        return res.status(404).json({
          success: false,
          message: 'Assinatura não encontrada'
        });
      }

      res.json({
        success: true,
        data: signature.toVerificationData()
      });

    } catch (error) {
      console.error('❌ Erro ao buscar assinatura:', error);
      next(error);
    }
  }

  /**
   * Verifica integridade de uma assinatura
   */
  async verifySignatureIntegrity(req, res, next) {
    try {
      const { id } = req.params;

      const signature = await EnhancedSignature.findByPk(id);
      if (!signature) {
        return res.status(404).json({
          success: false,
          message: 'Assinatura não encontrada'
        });
      }

      console.log('🔍 Verificando integridade da assinatura:', id);

      // Preparar dados para verificação
      const signatureData = {
        documentData: {
          employeeId: signature.employeeId,
          equipmentId: signature.document?.EquipmentId,
          deliveryDate: signature.document?.deliveryDate,
          quantity: signature.document?.quantity,
          deliveryType: signature.document?.deliveryType,
          formVersion: '1.0'
        },
        signatureImage: signature.signatureImage,
        timestampData: signature.timestampData,
        geolocationData: signature.geolocationData,
        contextMetadata: signature.contextMetadata
      };

      // Executar verificação de integridade
      const verificationResult = await IntegrityService.verifySignatureIntegrity({
        id: signature.id,
        integrityData: signature.integrityData,
        ...signatureData
      });

      // Atualizar contador de verificações
      await signature.updateVerificationCount();

      // Atualizar status se necessário
      if (signature.status !== verificationResult.overall_status) {
        signature.status = verificationResult.overall_status;
        await signature.save();
      }

      res.json({
        success: true,
        data: verificationResult
      });

    } catch (error) {
      console.error('❌ Erro na verificação de integridade:', error);
      next(error);
    }
  }

  /**
   * Gera certificado de autenticidade
   */
  async generateAuthenticityBadge(req, res, next) {
    try {
      const { id } = req.params;

      const signature = await EnhancedSignature.findByPk(id, {
        include: [
          { model: Employee, as: 'employee' },
          { model: User, as: 'user' }
        ]
      });

      if (!signature) {
        return res.status(404).json({
          success: false,
          message: 'Assinatura não encontrada'
        });
      }

      // Gerar dados do certificado
      const authenticityData = signature.generateAuthenticityData();

      // Executar verificação atual
      const verificationResult = await IntegrityService.verifySignatureIntegrity(signature);

      res.json({
        success: true,
        data: {
          certificate: authenticityData,
          verification: verificationResult,
          generated_at: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('❌ Erro ao gerar certificado:', error);
      next(error);
    }
  }

  /**
   * Lista assinaturas de um documento
   */
  async getDocumentSignatures(req, res, next) {
    try {
      const { documentId } = req.params;

      const signatures = await EnhancedSignature.findAll({
        where: { documentId },
        include: [
          { model: Employee, as: 'employee' },
          { model: User, as: 'user' }
        ],
        order: [['createdAt', 'DESC']]
      });

      res.json({
        success: true,
        count: signatures.length,
        data: signatures.map(sig => ({
          id: sig.id,
          employeeId: sig.employeeId,
          employeeName: sig.employee?.name,
          signatureType: sig.signatureType,
          timestamp: sig.timestampUTC,
          coordinates: sig.coordinates,
          confidenceScore: sig.confidenceScore,
          status: sig.status,
          verificationCount: sig.verificationCount,
          createdAt: sig.createdAt
        }))
      });

    } catch (error) {
      console.error('❌ Erro ao listar assinaturas do documento:', error);
      next(error);
    }
  }

  /**
   * Lista assinaturas de um funcionário
   */
  async getEmployeeSignatures(req, res, next) {
    try {
      const { employeeId } = req.params;
      const { page = 1, limit = 10 } = req.query;

      const offset = (page - 1) * limit;

      const { count, rows: signatures } = await EnhancedSignature.findAndCountAll({
        where: { employeeId },
        include: [
          { model: EquipmentDelivery, as: 'document' },
          { model: User, as: 'user' }
        ],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: offset
      });

      res.json({
        success: true,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(count / limit)
        },
        data: signatures.map(sig => ({
          id: sig.id,
          documentId: sig.documentId,
          signatureType: sig.signatureType,
          timestamp: sig.timestampUTC,
          coordinates: sig.coordinates,
          confidenceScore: sig.confidenceScore,
          status: sig.status,
          createdAt: sig.createdAt
        }))
      });

    } catch (error) {
      console.error('❌ Erro ao listar assinaturas do funcionário:', error);
      next(error);
    }
  }

  /**
   * Estatísticas de assinaturas
   */
  async getSignatureStats(req, res, next) {
    try {
      const { period = '30' } = req.query; // dias
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(period));

      const stats = await EnhancedSignature.findAll({
        where: {
          createdAt: {
            [require('sequelize').Op.gte]: startDate
          }
        },
        attributes: [
          'status',
          [require('sequelize').fn('COUNT', '*'), 'count'],
          [require('sequelize').fn('AVG', require('sequelize').col('integrityData.confidence_score')), 'avg_confidence']
        ],
        group: ['status'],
        raw: true
      });

      const totalSignatures = await EnhancedSignature.count({
        where: {
          createdAt: {
            [require('sequelize').Op.gte]: startDate
          }
        }
      });

      res.json({
        success: true,
        data: {
          period_days: parseInt(period),
          total_signatures: totalSignatures,
          status_breakdown: stats,
          generated_at: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('❌ Erro ao gerar estatísticas:', error);
      next(error);
    }
  }
}

module.exports = new EnhancedSignatureController();
