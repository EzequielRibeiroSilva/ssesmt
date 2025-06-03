import api from './api';
import geolocationService from './geolocationService';
import deviceFingerprintService from './deviceFingerprintService';

class EnhancedSignatureService {
  constructor() {
    this.baseUrl = '/enhanced-signatures';
  }

  /**
   * Cria uma nova assinatura avançada
   * @param {Object} signatureData - Dados da assinatura
   * @returns {Promise<Object>} Resposta da API
   */
  async createEnhancedSignature(signatureData) {
    try {
      console.log('🖋️ Criando assinatura avançada...');

      // Validar dados obrigatórios
      if (!signatureData.documentId || !signatureData.employeeId || !signatureData.signatureImage) {
        throw new Error('documentId, employeeId e signatureImage são obrigatórios');
      }

      // Coletar geolocalização (se permitido)
      let geolocationData = null;
      try {
        console.log('📍 Coletando geolocalização...');
        geolocationData = await geolocationService.getCurrentPositionWithFallback();
        console.log('✅ Geolocalização coletada:', {
          accuracy: geolocationData.accuracy,
          quality: geolocationService.assessLocationQuality(geolocationData).quality
        });
      } catch (geoError) {
        console.warn('⚠️ Falha na geolocalização:', geoError.message);
        // Continuar sem geolocalização
      }

      // Coletar metadados do dispositivo
      console.log('🔍 Coletando metadados do dispositivo...');
      const contextMetadata = deviceFingerprintService.collectContextMetadata({
        module: 'epi_signature',
        userRole: signatureData.userRole,
        companyId: signatureData.companyId
      });

      // Preparar payload para o backend
      const payload = {
        documentId: signatureData.documentId,
        employeeId: signatureData.employeeId,
        signatureImage: signatureData.signatureImage,
        signatureType: signatureData.signatureType || 'delivery',
        geolocationData: geolocationData ? geolocationService.createLocationPayload(geolocationData) : null,
        deviceData: contextMetadata.device,
        applicationData: contextMetadata.application,
        workLocation: signatureData.workLocation || null
      };

      console.log('📤 Enviando assinatura para o backend...');
      const response = await api.post(this.baseUrl, payload);

      console.log('✅ Assinatura avançada criada com sucesso:', response.data.data.id);
      return response.data;

    } catch (error) {
      console.error('❌ Erro ao criar assinatura avançada:', error);
      throw error;
    }
  }

  /**
   * Busca assinatura por ID
   * @param {string} signatureId - ID da assinatura
   * @returns {Promise<Object>} Dados da assinatura
   */
  async getSignatureById(signatureId) {
    try {
      const response = await api.get(`${this.baseUrl}/${signatureId}`);
      return response.data;
    } catch (error) {
      console.error('❌ Erro ao buscar assinatura:', error);
      throw error;
    }
  }

  /**
   * Verifica integridade de uma assinatura
   * @param {string} signatureId - ID da assinatura
   * @returns {Promise<Object>} Resultado da verificação
   */
  async verifySignatureIntegrity(signatureId) {
    try {
      console.log('🔍 Verificando integridade da assinatura:', signatureId);
      const response = await api.post(`${this.baseUrl}/${signatureId}/verify`);
      console.log('✅ Verificação concluída:', response.data.data.overall_status);
      return response.data;
    } catch (error) {
      console.error('❌ Erro na verificação:', error);
      throw error;
    }
  }

  /**
   * Gera certificado de autenticidade
   * @param {string} signatureId - ID da assinatura
   * @returns {Promise<Object>} Dados do certificado
   */
  async generateAuthenticityBadge(signatureId) {
    try {
      const response = await api.get(`${this.baseUrl}/${signatureId}/certificate`);
      return response.data;
    } catch (error) {
      console.error('❌ Erro ao gerar certificado:', error);
      throw error;
    }
  }

  /**
   * Lista todas as assinaturas do sistema
   * @param {Object} options - Opções de filtro e paginação
   * @returns {Promise<Object>} Lista de assinaturas
   */
  async getAllSignatures(options = {}) {
    try {
      console.log('📋 Buscando todas as assinaturas do sistema...');

      const params = new URLSearchParams();
      if (options.page) params.append('page', options.page);
      if (options.limit) params.append('limit', options.limit);
      if (options.status) params.append('status', options.status);
      if (options.employeeName) params.append('employeeName', options.employeeName);
      if (options.dateFrom) params.append('dateFrom', options.dateFrom);
      if (options.dateTo) params.append('dateTo', options.dateTo);
      if (options.confidenceMin) params.append('confidenceMin', options.confidenceMin);
      if (options.hasLocation !== undefined) params.append('hasLocation', options.hasLocation);
      if (options.unitId) params.append('unitId', options.unitId);

      const url = `${this.baseUrl}/all${params.toString() ? '?' + params.toString() : ''}`;
      const response = await api.get(url);

      console.log(`✅ ${response.data.data.length} assinaturas encontradas`);
      return response.data;
    } catch (error) {
      console.error('❌ Erro ao listar todas as assinaturas:', error);
      throw error;
    }
  }

  /**
   * Lista assinaturas de um documento
   * @param {string} documentId - ID do documento
   * @returns {Promise<Object>} Lista de assinaturas
   */
  async getDocumentSignatures(documentId) {
    try {
      const response = await api.get(`${this.baseUrl}/document/${documentId}`);
      return response.data;
    } catch (error) {
      console.error('❌ Erro ao listar assinaturas do documento:', error);
      throw error;
    }
  }

  /**
   * Lista assinaturas de um funcionário
   * @param {string} employeeId - ID do funcionário
   * @param {Object} options - Opções de paginação
   * @returns {Promise<Object>} Lista de assinaturas
   */
  async getEmployeeSignatures(employeeId, options = {}) {
    try {
      const params = new URLSearchParams();
      if (options.page) params.append('page', options.page);
      if (options.limit) params.append('limit', options.limit);

      const url = `${this.baseUrl}/employee/${employeeId}${params.toString() ? '?' + params.toString() : ''}`;
      const response = await api.get(url);
      return response.data;
    } catch (error) {
      console.error('❌ Erro ao listar assinaturas do funcionário:', error);
      throw error;
    }
  }

  /**
   * Obtém estatísticas de assinaturas
   * @param {number} period - Período em dias
   * @param {string} unitId - ID da unidade (opcional)
   * @returns {Promise<Object>} Estatísticas
   */
  async getSignatureStats(period = 30, unitId = null) {
    try {
      const params = new URLSearchParams();
      params.append('period', period);
      if (unitId) params.append('unitId', unitId);

      const response = await api.get(`${this.baseUrl}/stats?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('❌ Erro ao obter estatísticas:', error);
      throw error;
    }
  }

  /**
   * Faz download do PDF de certificado de assinatura
   * @param {string} signatureId - ID da assinatura
   * @returns {Promise<Blob>} Blob do PDF
   */
  async downloadSignaturePDF(signatureId) {
    try {
      console.log(`📄 Fazendo download do PDF da assinatura: ${signatureId}`);

      const response = await api.get(`${this.baseUrl}/${signatureId}/download`, {
        responseType: 'blob'
      });

      console.log('✅ PDF baixado com sucesso');
      return response.data;
    } catch (error) {
      console.error('❌ Erro ao baixar PDF:', error);
      throw error;
    }
  }

  /**
   * Faz download do relatório consolidado de assinaturas do funcionário
   * @param {string} employeeId - ID do funcionário
   * @returns {Promise<void>} Download automático
   */
  async downloadEmployeeReport(employeeId) {
    try {
      console.log(`📊 Fazendo download do relatório do funcionário: ${employeeId}`);

      const response = await api.get(`${this.baseUrl}/employee/${employeeId}/download`, {
        responseType: 'blob'
      });

      // Criar URL do blob
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);

      // Criar link temporário para download
      const link = document.createElement('a');
      link.href = url;

      // Nome do arquivo baseado no cabeçalho ou padrão
      const contentDisposition = response.headers['content-disposition'];
      let filename = 'relatorio-funcionario.pdf';

      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      link.download = filename;
      document.body.appendChild(link);
      link.click();

      // Limpeza
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      console.log(`✅ Download do relatório concluído: ${filename}`);
      return { success: true };

    } catch (error) {
      console.error('❌ Erro ao fazer download do relatório:', error);
      throw new Error('Erro ao fazer download do relatório. Tente novamente.');
    }
  }

  /**
   * Baixa a ficha de EPI do funcionário usando a API do backend
   * @param {string} employeeId - ID do funcionário
   * @returns {Promise<void>} Download automático da ficha
   */
  async downloadEmployeeEPIForm(employeeId) {
    try {
      console.log(`🚀 INICIANDO DOWNLOAD DA FICHA DE EPI - Funcionário: ${employeeId}`);

      const response = await api.get(`/epis/delivery/employee/${employeeId}/download-form`, {
        responseType: 'blob'
      });

      console.log('📄 Resposta recebida do backend:', response);

      // Criar URL do blob
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);

      // Criar link temporário para download
      const link = document.createElement('a');
      link.href = url;

      // Nome do arquivo baseado no cabeçalho ou padrão
      const contentDisposition = response.headers['content-disposition'];
      let filename = 'ficha-epi-funcionario.pdf';

      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      console.log(`📁 Nome do arquivo: ${filename}`);

      link.download = filename;
      document.body.appendChild(link);
      link.click();

      // Limpeza
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      console.log(`✅ Download da ficha de EPI concluído: ${filename}`);
      return { success: true };

    } catch (error) {
      console.error('❌ Erro ao fazer download da ficha de EPI:', error);
      console.error('❌ Detalhes do erro:', error.response?.data, error.response?.status);
      throw new Error('Erro ao fazer download da ficha de EPI. Tente novamente.');
    }
  }

  /**
   * Verificação em lote de assinaturas
   * @param {Array<string>} signatureIds - IDs das assinaturas
   * @returns {Promise<Object>} Resultados da verificação
   */
  async batchVerifySignatures(signatureIds) {
    try {
      console.log(`🔍 Verificação em lote de ${signatureIds.length} assinaturas`);
      const response = await api.post(`${this.baseUrl}/batch-verify`, {
        signatureIds: signatureIds
      });
      console.log('✅ Verificação em lote concluída');
      return response.data;
    } catch (error) {
      console.error('❌ Erro na verificação em lote:', error);
      throw error;
    }
  }

  /**
   * Testa disponibilidade de recursos avançados
   * @returns {Promise<Object>} Status dos recursos
   */
  async testAdvancedFeatures() {
    try {
      console.log('🧪 Testando recursos avançados...');

      const features = {
        geolocation: {
          available: geolocationService.isGeolocationAvailable(),
          permission: null,
          quality: null
        },
        deviceFingerprint: {
          available: true,
          fingerprint: null,
          anomalies: []
        },
        timestamp: {
          available: true,
          precision: 'milliseconds'
        }
      };

      // Testar geolocalização
      if (features.geolocation.available) {
        try {
          features.geolocation.permission = await geolocationService.requestLocationPermission();
          if (features.geolocation.permission === 'granted') {
            const location = await geolocationService.getCurrentPosition({ timeout: 5000 });
            features.geolocation.quality = geolocationService.assessLocationQuality(location);
          }
        } catch (error) {
          features.geolocation.error = error.message;
        }
      }

      // Testar device fingerprint
      try {
        const metadata = deviceFingerprintService.collectContextMetadata();
        features.deviceFingerprint.fingerprint = metadata.device.fingerprint;
        features.deviceFingerprint.anomalies = deviceFingerprintService.detectAnomalies(metadata.device);
      } catch (error) {
        features.deviceFingerprint.error = error.message;
      }

      console.log('✅ Teste de recursos concluído:', {
        geolocation: features.geolocation.available,
        permission: features.geolocation.permission,
        fingerprint: !!features.deviceFingerprint.fingerprint
      });

      return features;

    } catch (error) {
      console.error('❌ Erro no teste de recursos:', error);
      throw error;
    }
  }

  /**
   * Prepara dados para assinatura tradicional (fallback)
   * @param {Object} signatureData - Dados básicos da assinatura
   * @returns {Object} Dados preparados
   */
  prepareTraditionalSignature(signatureData) {
    console.log('📝 Preparando assinatura tradicional (fallback)...');
    
    // Coletar apenas metadados básicos
    const basicMetadata = {
      userAgent: navigator.userAgent,
      timestamp: new Date().toISOString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: navigator.language
    };

    return {
      documentId: signatureData.documentId,
      employeeId: signatureData.employeeId,
      signatureImage: signatureData.signatureImage,
      signatureType: signatureData.signatureType || 'delivery',
      basicMetadata: basicMetadata
    };
  }

  /**
   * Cria assinatura com fallback automático
   * @param {Object} signatureData - Dados da assinatura
   * @returns {Promise<Object>} Resposta da API
   */
  async createSignatureWithFallback(signatureData) {
    try {
      // Tentar criar assinatura avançada
      return await this.createEnhancedSignature(signatureData);
    } catch (error) {
      console.warn('⚠️ Falha na assinatura avançada, usando fallback tradicional:', error.message);
      
      // Fallback para assinatura tradicional
      const traditionalData = this.prepareTraditionalSignature(signatureData);
      
      // Aqui você pode chamar o serviço de assinatura tradicional
      // Por exemplo: return await traditionalSignatureService.create(traditionalData);
      
      throw new Error('Fallback para assinatura tradicional não implementado ainda');
    }
  }
}

export default new EnhancedSignatureService();
