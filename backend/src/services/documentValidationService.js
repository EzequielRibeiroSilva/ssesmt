const crypto = require('crypto');
const { sequelize } = require('../models');
const logger = require('../utils/logger');

/**
 * Serviço para validação e armazenamento de hashes de documentos
 * Usado para verificação de integridade de PDFs assinados digitalmente
 */
class DocumentValidationService {
  
  /**
   * Calcula hash SHA-256 de um buffer de documento
   * @param {Buffer} documentBuffer - Buffer do documento PDF
   * @returns {string} Hash SHA-256 em formato hexadecimal
   */
  calculateDocumentHash(documentBuffer) {
    try {
      console.log('🔍 [DEBUG] Tipo do parâmetro recebido:', typeof documentBuffer);
      console.log('🔍 [DEBUG] É Buffer?', Buffer.isBuffer(documentBuffer));
      console.log('🔍 [DEBUG] É Uint8Array?', documentBuffer instanceof Uint8Array);
      console.log('🔍 [DEBUG] Constructor:', documentBuffer?.constructor?.name);

      // Converter Uint8Array para Buffer se necessário
      if (!Buffer.isBuffer(documentBuffer)) {
        if (documentBuffer instanceof Uint8Array) {
          documentBuffer = Buffer.from(documentBuffer);
          console.log('🔄 Convertido Uint8Array para Buffer para cálculo de hash');
        } else {
          throw new Error('Parâmetro deve ser um Buffer ou Uint8Array válido');
        }
      }

      if (documentBuffer.length === 0) {
        throw new Error('Buffer do documento está vazio');
      }

      const hash = crypto.createHash('sha256').update(documentBuffer).digest('hex');
      console.log('🔐 Hash SHA-256 calculado:', {
        bufferSize: documentBuffer.length,
        hashLength: hash.length,
        hashPreview: hash.substring(0, 16) + '...'
      });

      return hash;
    } catch (error) {
      console.error('❌ Erro ao calcular hash do documento:', error);
      throw error;
    }
  }

  /**
   * Armazena hash do documento no banco de dados
   * @param {Object} hashData - Dados do hash para armazenamento
   * @param {string} hashData.hash - Hash SHA-256 do documento
   * @param {string} hashData.documentType - Tipo do documento (EPI_FORM, TRAINING_CERTIFICATE, etc.)
   * @param {string} hashData.employeeId - ID do funcionário relacionado
   * @param {string} hashData.companyId - ID da empresa
   * @param {string} hashData.fileName - Nome do arquivo original
   * @param {Object} hashData.metadata - Metadados adicionais
   * @returns {Object} Resultado do armazenamento
   */
  async storeDocumentHash(hashData) {
    const transaction = await sequelize.transaction();
    
    try {
      const { hash, documentType, employeeId, companyId, fileName, metadata = {} } = hashData;

      // Validar dados obrigatórios
      if (!hash || !documentType || !employeeId || !companyId) {
        throw new Error('Dados obrigatórios ausentes: hash, documentType, employeeId, companyId');
      }

      // Verificar se hash já existe (evitar duplicatas)
      const existingHash = await sequelize.query(
        'SELECT id FROM "DocumentHashes" WHERE "documentHash" = :hash LIMIT 1',
        {
          replacements: { hash },
          type: sequelize.QueryTypes.SELECT,
          transaction
        }
      );

      if (existingHash.length > 0) {
        await transaction.rollback();
        return {
          success: false,
          message: 'Hash já existe no banco de dados',
          hashId: existingHash[0].id
        };
      }

      // Inserir novo hash (adaptado para estrutura existente)
      const result = await sequelize.query(
        `INSERT INTO "DocumentHashes"
         (id, "documentHash", "documentType", "employeeId", "CompanyId", "relatedDocumentId", "documentMetadata", status, "generatedBy", "createdAt", "updatedAt")
         VALUES (gen_random_uuid(), :hash, :documentType, :employeeId, :companyId, :employeeId, :metadata, 'ATIVO', 'df6edad5-035e-49c7-b7ef-28f1ad2e6df0', NOW(), NOW())
         RETURNING id, "documentHash", "createdAt"`,
        {
          replacements: {
            hash,
            documentType: 'FICHA_EPI',
            employeeId,
            companyId,
            metadata: JSON.stringify({
              fileName: fileName || null,
              ...metadata
            })
          },
          type: sequelize.QueryTypes.INSERT,
          transaction
        }
      );

      await transaction.commit();

      console.log('✅ Hash do documento armazenado com sucesso:', {
        hashId: result[0][0].id,
        documentType,
        employeeId,
        hashPreview: hash.substring(0, 16) + '...'
      });

      return {
        success: true,
        message: 'Hash armazenado com sucesso',
        hashId: result[0][0].id,
        hash: result[0][0].documentHash,
        createdAt: result[0][0].createdAt
      };

    } catch (error) {
      await transaction.rollback();
      console.error('❌ Erro ao armazenar hash do documento:', error);
      throw error;
    }
  }

  /**
   * Valida um documento através do seu código de validação
   * @param {string} validationCode - Código de validação público
   * @returns {Object} Resultado da validação
   */
  async validateDocument(validationCode) {
    try {
      if (!validationCode || typeof validationCode !== 'string') {
        throw new Error('Código de validação inválido');
      }

      // Buscar documento pelo código de validação (adaptado para estrutura existente)
      const document = await sequelize.query(
        `SELECT
           dh.id,
           dh."documentHash" as hash,
           dh."documentType",
           dh."documentMetadata" as metadata,
           dh."createdAt",
           e.name as "employeeName",
           e.matricula as "employeeMatricula",
           c.name as "companyName"
         FROM "DocumentHashes" dh
         LEFT JOIN "Employees" e ON dh."employeeId" = e.id
         LEFT JOIN "Companies" c ON dh."CompanyId" = c.id
         WHERE dh.id = :validationCode OR dh."documentHash" = :validationCode
         LIMIT 1`,
        {
          replacements: { validationCode },
          type: sequelize.QueryTypes.SELECT
        }
      );

      if (document.length === 0) {
        return {
          valid: false,
          message: 'Documento não encontrado ou código de validação inválido',
          code: 'DOCUMENT_NOT_FOUND'
        };
      }

      const doc = document[0];
      const createdAt = new Date(doc.createdAt);
      const now = new Date();
      const ageInDays = Math.floor((now - createdAt) / (1000 * 60 * 60 * 24));

      return {
        valid: true,
        message: 'Documento válido e verificado',
        document: {
          id: doc.id,
          type: doc.documentType,
          fileName: doc.metadata ? (typeof doc.metadata === 'string' ? JSON.parse(doc.metadata).fileName : doc.metadata.fileName) : null,
          createdAt: doc.createdAt,
          ageInDays,
          employee: {
            name: doc.employeeName,
            matricula: doc.employeeMatricula
          },
          company: {
            name: doc.companyName
          },
          metadata: doc.metadata ? (typeof doc.metadata === 'string' ? JSON.parse(doc.metadata) : doc.metadata) : {}
        }
      };

    } catch (error) {
      console.error('❌ Erro ao validar documento:', error);
      return {
        valid: false,
        message: 'Erro interno na validação do documento',
        code: 'VALIDATION_ERROR',
        error: error.message
      };
    }
  }

  /**
   * Gera código de validação público para um documento
   * @param {string} hashId - ID do hash no banco de dados
   * @returns {string} Código de validação público
   */
  generateValidationCode(hashId) {
    try {
      // Por simplicidade, usar o próprio ID como código de validação
      // Em produção, pode-se usar um hash ou código mais complexo
      return hashId;
    } catch (error) {
      console.error('❌ Erro ao gerar código de validação:', error);
      throw error;
    }
  }
  /**
   * Verifica se um PDF possui assinatura digital
   * @param {Buffer} pdfBuffer - Buffer do PDF
   * @returns {Object} Informações sobre a assinatura
   */
  checkDigitalSignature(pdfBuffer) {
    try {
      // Converter Uint8Array para Buffer se necessário
      if (!Buffer.isBuffer(pdfBuffer)) {
        if (pdfBuffer instanceof Uint8Array) {
          pdfBuffer = Buffer.from(pdfBuffer);
        } else {
          throw new Error('Parâmetro deve ser um Buffer ou Uint8Array válido');
        }
      }

      const pdfString = pdfBuffer.toString('latin1');

      // Verificar se há assinatura MOCK
      const hasMockSignature = pdfString.includes('SSESMT_DIGITAL_SIGNATURE_MOCK');

      // Verificar se há metadados de assinatura real
      const hasSignatureMetadata = pdfString.includes('/Type /Sig') ||
                                   pdfString.includes('/SubFilter /adbe.pkcs7.detached') ||
                                   pdfString.includes('/SubFilter /adbe.pkcs7.sha1');

      // Verificar tamanho (PDFs assinados são maiores)
      const originalSize = pdfBuffer.length;
      const hasIncreasedSize = originalSize > 250000; // Threshold para detectar assinatura

      return {
        hasSignature: hasMockSignature || hasSignatureMetadata,
        signatureType: hasMockSignature ? 'MOCK' : hasSignatureMetadata ? 'REAL' : 'NONE',
        pdfSize: originalSize,
        metadata: {
          mockSignature: hasMockSignature,
          realSignature: hasSignatureMetadata,
          sizeIndicatesSignature: hasIncreasedSize
        }
      };

    } catch (error) {
      console.error('❌ Erro ao verificar assinatura digital:', error);
      return {
        hasSignature: false,
        signatureType: 'ERROR',
        error: error.message
      };
    }
  }
}

module.exports = new DocumentValidationService();
