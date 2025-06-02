const crypto = require('crypto');

class IntegrityService {
  constructor() {
    this.hashAlgorithm = 'sha256';
    this.encoding = 'hex';
  }

  /**
   * Gera hash completo de integridade para uma assinatura
   * @param {Object} signatureData - Dados completos da assinatura
   * @returns {Object} Dados de integridade
   */
  generateSignatureIntegrity(signatureData) {
    try {
      console.log('🔒 Gerando dados de integridade...');

      // Hash do documento/formulário
      const documentHash = this.generateDocumentHash(signatureData.documentData);
      
      // Hash da imagem da assinatura
      const signatureImageHash = this.generateSignatureImageHash(signatureData.signatureImage);
      
      // Hash dos metadados
      const metadataHash = this.generateMetadataHash({
        timestamp: signatureData.timestampData,
        geolocation: signatureData.geolocationData,
        context: signatureData.contextMetadata
      });

      // Hash combinado de todos os elementos
      const combinedHash = this.generateCombinedHash({
        document: documentHash,
        signature: signatureImageHash,
        metadata: metadataHash
      });

      // Calcular score de confiança
      const confidenceScore = this.calculateConfidenceScore(signatureData);

      // Estrutura completa de integridade
      const integrityData = {
        document_hash: documentHash,
        signature_hash: signatureImageHash,
        metadata_hash: metadataHash,
        combined_hash: combinedHash,
        hash_algorithm: this.hashAlgorithm,
        confidence_score: confidenceScore,
        integrity_version: '1.0',
        created_at: new Date().toISOString(),
        verification_count: 0,
        last_verification: null,
        status: 'created',
        chain_hash: null // Será preenchido se houver assinatura anterior
      };

      console.log('✅ Integridade gerada:', {
        document_hash: documentHash.substring(0, 16) + '...',
        signature_hash: signatureImageHash.substring(0, 16) + '...',
        combined_hash: combinedHash.substring(0, 16) + '...',
        confidence_score: confidenceScore
      });

      return integrityData;

    } catch (error) {
      console.error('❌ Erro ao gerar integridade:', error);
      throw new Error(`Falha na geração de integridade: ${error.message}`);
    }
  }

  /**
   * Gera hash do documento/formulário
   * @param {Object} documentData - Dados do documento
   * @returns {string} Hash SHA-256
   */
  generateDocumentHash(documentData) {
    // Normalizar dados do documento para hash consistente
    const normalizedData = {
      employee_id: documentData.employeeId,
      equipment_id: documentData.equipmentId,
      delivery_date: documentData.deliveryDate,
      quantity: documentData.quantity,
      delivery_type: documentData.deliveryType,
      // Incluir outros campos relevantes do formulário
      form_version: documentData.formVersion || '1.0'
    };

    const dataString = JSON.stringify(normalizedData, Object.keys(normalizedData).sort());
    return crypto.createHash(this.hashAlgorithm).update(dataString).digest(this.encoding);
  }

  /**
   * Gera hash da imagem da assinatura
   * @param {string} signatureImage - Dados da imagem (base64)
   * @returns {string} Hash SHA-256
   */
  generateSignatureImageHash(signatureImage) {
    if (!signatureImage) {
      throw new Error('Imagem da assinatura é obrigatória');
    }

    // Remover prefixo data:image se presente
    const imageData = signatureImage.replace(/^data:image\/[a-z]+;base64,/, '');
    
    return crypto.createHash(this.hashAlgorithm).update(imageData).digest(this.encoding);
  }

  /**
   * Gera hash dos metadados
   * @param {Object} metadata - Metadados (timestamp, geolocalização, contexto)
   * @returns {string} Hash SHA-256
   */
  generateMetadataHash(metadata) {
    // Normalizar metadados para hash consistente
    const normalizedMetadata = {
      timestamp_utc: metadata.timestamp?.utc,
      timestamp_hash: metadata.timestamp?.hash,
      coordinates: {
        latitude: metadata.geolocation?.coordinates?.latitude,
        longitude: metadata.geolocation?.coordinates?.longitude,
        accuracy: metadata.geolocation?.coordinates?.accuracy
      },
      device_fingerprint: metadata.context?.device?.fingerprint,
      ip_address: metadata.context?.network?.ip_address
    };

    const dataString = JSON.stringify(normalizedMetadata, Object.keys(normalizedMetadata).sort());
    return crypto.createHash(this.hashAlgorithm).update(dataString).digest(this.encoding);
  }

  /**
   * Gera hash combinado de todos os elementos
   * @param {Object} hashes - Objeto com todos os hashes
   * @returns {string} Hash SHA-256 combinado
   */
  generateCombinedHash(hashes) {
    const combinedString = [
      hashes.document,
      hashes.signature,
      hashes.metadata
    ].join('|');

    return crypto.createHash(this.hashAlgorithm).update(combinedString).digest(this.encoding);
  }

  /**
   * Calcula score de confiança baseado na qualidade dos dados
   * @param {Object} signatureData - Dados da assinatura
   * @returns {number} Score de 0 a 100
   */
  calculateConfidenceScore(signatureData) {
    let score = 0;

    // Timestamp (25 pontos)
    if (signatureData.timestampData) {
      score += 15; // Timestamp presente
      if (!signatureData.timestampData.system_fallback) score += 10; // NTP sync
    }

    // Geolocalização (25 pontos)
    if (signatureData.geolocationData) {
      score += 10; // Localização presente
      
      const accuracy = signatureData.geolocationData.coordinates?.accuracy;
      if (accuracy) {
        if (accuracy <= 10) score += 15; // Excelente precisão
        else if (accuracy <= 50) score += 10; // Boa precisão
        else if (accuracy <= 100) score += 5; // Precisão razoável
      }
    }

    // Validação de local de trabalho (20 pontos)
    if (signatureData.geolocationData?.validation?.within_work_area) {
      score += 20;
    }

    // Metadados de contexto (15 pontos)
    if (signatureData.contextMetadata) {
      score += 5; // Metadados presentes
      if (signatureData.contextMetadata.device?.fingerprint) score += 5; // Device fingerprint
      if (signatureData.contextMetadata.network?.ip_address) score += 5; // IP address
    }

    // Qualidade da assinatura (15 pontos)
    if (signatureData.signatureImage) {
      score += 10; // Assinatura presente
      // Adicionar 5 pontos se assinatura tem tamanho razoável (não muito pequena)
      if (signatureData.signatureImage.length > 1000) score += 5;
    }

    return Math.min(100, Math.max(0, score));
  }

  /**
   * Verifica integridade de uma assinatura
   * @param {Object} signatureRecord - Registro da assinatura do banco
   * @returns {Object} Resultado da verificação
   */
  async verifySignatureIntegrity(signatureRecord) {
    try {
      console.log('🔍 Verificando integridade da assinatura...');

      const results = {
        signature_id: signatureRecord.id,
        verification_timestamp: new Date().toISOString(),
        overall_status: 'verified',
        details: {},
        confidence_score: 0,
        issues: []
      };

      // Verificar hash do documento
      try {
        const currentDocumentHash = this.generateDocumentHash(signatureRecord.documentData);
        const storedDocumentHash = signatureRecord.integrityData.document_hash;
        
        results.details.document_integrity = {
          valid: currentDocumentHash === storedDocumentHash,
          current_hash: currentDocumentHash,
          stored_hash: storedDocumentHash
        };

        if (!results.details.document_integrity.valid) {
          results.issues.push('Document hash mismatch');
          results.overall_status = 'tampered';
        }
      } catch (error) {
        results.details.document_integrity = { error: error.message };
        results.issues.push('Document verification failed');
      }

      // Verificar hash da assinatura
      try {
        const currentSignatureHash = this.generateSignatureImageHash(signatureRecord.signatureImage);
        const storedSignatureHash = signatureRecord.integrityData.signature_hash;
        
        results.details.signature_integrity = {
          valid: currentSignatureHash === storedSignatureHash,
          current_hash: currentSignatureHash,
          stored_hash: storedSignatureHash
        };

        if (!results.details.signature_integrity.valid) {
          results.issues.push('Signature hash mismatch');
          results.overall_status = 'tampered';
        }
      } catch (error) {
        results.details.signature_integrity = { error: error.message };
        results.issues.push('Signature verification failed');
      }

      // Verificar hash dos metadados
      try {
        const currentMetadataHash = this.generateMetadataHash({
          timestamp: signatureRecord.timestampData,
          geolocation: signatureRecord.geolocationData,
          context: signatureRecord.contextMetadata
        });
        const storedMetadataHash = signatureRecord.integrityData.metadata_hash;
        
        results.details.metadata_integrity = {
          valid: currentMetadataHash === storedMetadataHash,
          current_hash: currentMetadataHash,
          stored_hash: storedMetadataHash
        };

        if (!results.details.metadata_integrity.valid) {
          results.issues.push('Metadata hash mismatch');
          results.overall_status = 'tampered';
        }
      } catch (error) {
        results.details.metadata_integrity = { error: error.message };
        results.issues.push('Metadata verification failed');
      }

      // Verificar hash combinado
      if (results.details.document_integrity?.valid && 
          results.details.signature_integrity?.valid && 
          results.details.metadata_integrity?.valid) {
        
        const currentCombinedHash = this.generateCombinedHash({
          document: results.details.document_integrity.current_hash,
          signature: results.details.signature_integrity.current_hash,
          metadata: results.details.metadata_integrity.current_hash
        });
        
        const storedCombinedHash = signatureRecord.integrityData.combined_hash;
        
        results.details.combined_integrity = {
          valid: currentCombinedHash === storedCombinedHash,
          current_hash: currentCombinedHash,
          stored_hash: storedCombinedHash
        };

        if (!results.details.combined_integrity.valid) {
          results.issues.push('Combined hash mismatch');
          results.overall_status = 'tampered';
        }
      }

      // Calcular score de confiança atual
      results.confidence_score = signatureRecord.integrityData.confidence_score || 0;

      // Determinar status final
      if (results.issues.length === 0) {
        results.overall_status = 'verified';
      } else if (results.issues.length <= 2) {
        results.overall_status = 'suspicious';
      } else {
        results.overall_status = 'tampered';
      }

      console.log('✅ Verificação de integridade concluída:', {
        status: results.overall_status,
        issues_count: results.issues.length,
        confidence: results.confidence_score
      });

      return results;

    } catch (error) {
      console.error('❌ Erro na verificação de integridade:', error);
      return {
        signature_id: signatureRecord.id,
        verification_timestamp: new Date().toISOString(),
        overall_status: 'error',
        error: error.message,
        confidence_score: 0
      };
    }
  }

  /**
   * Gera cadeia de hash ligando com assinatura anterior
   * @param {string} previousSignatureHash - Hash da assinatura anterior
   * @param {string} currentCombinedHash - Hash combinado atual
   * @returns {string} Hash da cadeia
   */
  generateChainHash(previousSignatureHash, currentCombinedHash) {
    if (!previousSignatureHash) {
      return currentCombinedHash; // Primeira assinatura da cadeia
    }

    const chainString = `${previousSignatureHash}|${currentCombinedHash}`;
    return crypto.createHash(this.hashAlgorithm).update(chainString).digest(this.encoding);
  }

  /**
   * Gera relatório de integridade para auditoria
   * @param {Object} verificationResult - Resultado da verificação
   * @returns {Object} Relatório formatado
   */
  generateIntegrityReport(verificationResult) {
    return {
      signature_id: verificationResult.signature_id,
      verification_info: {
        timestamp: verificationResult.verification_timestamp,
        status: verificationResult.overall_status,
        confidence_score: verificationResult.confidence_score
      },
      integrity_checks: {
        document: verificationResult.details.document_integrity,
        signature: verificationResult.details.signature_integrity,
        metadata: verificationResult.details.metadata_integrity,
        combined: verificationResult.details.combined_integrity
      },
      issues: verificationResult.issues,
      summary: {
        total_checks: Object.keys(verificationResult.details).length,
        passed_checks: Object.values(verificationResult.details).filter(check => check.valid).length,
        failed_checks: verificationResult.issues.length,
        integrity_percentage: Math.round(
          (Object.values(verificationResult.details).filter(check => check.valid).length / 
           Object.keys(verificationResult.details).length) * 100
        )
      }
    };
  }
}

module.exports = new IntegrityService();
