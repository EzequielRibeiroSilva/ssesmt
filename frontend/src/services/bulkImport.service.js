/**
 * Serviço para importação em massa de colaboradores
 * FASE 3 - Frontend Interface de Usuário
 */

import api from './api';

class BulkImportService {
  constructor() {
    this.baseURL = '/employees/bulk-import';
  }

  /**
   * Download do template para importação
   * @param {string} format - Formato do template (csv ou xlsx)
   * @returns {Promise} Response com o arquivo
   */
  async downloadTemplate(format = 'xlsx') {
    try {
      const response = await api.get(`${this.baseURL}/template`, {
        params: { format },
        responseType: 'blob',
        headers: {
          'Accept': format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        }
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Erro no download do template:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erro no download do template'
      };
    }
  }

  /**
   * Upload e processamento inicial do arquivo
   * @param {File} file - Arquivo para upload
   * @param {string} unitId - ID da unidade selecionada
   * @returns {Promise} Resultado do processamento
   */
  async uploadFile(file, unitId = null) {
    try {
      console.log('📤 BulkImportService.uploadFile:', {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        unitId: unitId
      });

      const formData = new FormData();
      formData.append('file', file);

      // Adicionar unitId se fornecido
      if (unitId) {
        formData.append('unitId', unitId);
        console.log('✅ UnitId adicionado ao FormData:', unitId);
      } else {
        console.warn('⚠️ UnitId não fornecido');
      }

      console.log('🌐 Fazendo requisição para:', `${this.baseURL}/upload`);
      const response = await api.post(`${this.baseURL}/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      console.log('✅ Resposta recebida:', response.data);

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Erro no upload do arquivo:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erro no upload do arquivo'
      };
    }
  }

  /**
   * Validação detalhada dos dados
   * @param {string} uploadId - ID do upload
   * @returns {Promise} Resultado da validação
   */
  async validateData(uploadId) {
    try {
      const response = await api.post(`${this.baseURL}/validate`, {
        uploadId
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Erro na validação dos dados:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erro na validação dos dados'
      };
    }
  }

  /**
   * Confirmação e execução da importação
   * @param {string} uploadId - ID do upload
   * @param {Object} options - Opções da importação
   * @returns {Promise} Resultado da importação
   */
  async confirmImport(uploadId, options = {}) {
    try {
      const response = await api.post(`${this.baseURL}/confirm`, {
        uploadId,
        sendEmails: options.sendEmails !== false, // Default true
        ...options
      });

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Erro na confirmação da importação:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erro na importação'
      };
    }
  }

  /**
   * Consulta o status de uma importação
   * @param {string} importId - ID da importação
   * @returns {Promise} Status da importação
   */
  async getImportStatus(importId) {
    try {
      const response = await api.get(`${this.baseURL}/status/${importId}`);

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Erro ao consultar status:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erro ao consultar status'
      };
    }
  }

  /**
   * Consulta o status geral da funcionalidade
   * @returns {Promise} Status da funcionalidade
   */
  async getFeatureStatus() {
    try {
      const response = await api.get(`${this.baseURL}/status`);

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Erro ao consultar status da funcionalidade:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erro ao consultar status'
      };
    }
  }

  /**
   * Obtém estatísticas da fila de emails (apenas para admins)
   * @returns {Promise} Estatísticas da fila
   */
  async getQueueStats() {
    try {
      const response = await api.get(`${this.baseURL}/queue-stats`);

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Erro ao consultar estatísticas:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erro ao consultar estatísticas'
      };
    }
  }

  /**
   * Limpa a fila de emails (apenas para desenvolvimento)
   * @returns {Promise} Resultado da operação
   */
  async clearQueue() {
    try {
      const response = await api.post(`${this.baseURL}/clear-queue`);

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Erro ao limpar fila:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Erro ao limpar fila'
      };
    }
  }

  /**
   * Valida arquivo localmente antes do upload
   * @param {File} file - Arquivo para validação
   * @returns {Object} Resultado da validação
   */
  validateFileLocally(file) {
    const errors = [];
    const warnings = [];

    // Validar tipo
    const allowedTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];

    if (!allowedTypes.includes(file.type)) {
      errors.push('Tipo de arquivo não suportado. Use apenas CSV ou XLSX.');
    }

    // Validar tamanho (10MB)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      errors.push(`Arquivo muito grande. Tamanho máximo: ${(maxSize / 1024 / 1024).toFixed(1)}MB`);
    }

    // Validar tamanho mínimo
    if (file.size < 100) {
      errors.push('Arquivo muito pequeno ou vazio.');
    }

    // Avisos baseados no tamanho
    if (file.size > 5 * 1024 * 1024) {
      warnings.push('Arquivo grande pode demorar mais para processar.');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      fileInfo: {
        name: file.name,
        size: file.size,
        type: file.type,
        lastModified: file.lastModified
      }
    };
  }

  /**
   * Formata tamanho de arquivo para exibição
   * @param {number} bytes - Tamanho em bytes
   * @returns {string} Tamanho formatado
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Gera nome de arquivo para download
   * @param {string} format - Formato do arquivo
   * @returns {string} Nome do arquivo
   */
  generateTemplateFileName(format) {
    const timestamp = new Date().toISOString().split('T')[0];
    return `template_importacao_colaboradores_${timestamp}.${format}`;
  }
}

// Exportar instância única
export const bulkImportService = new BulkImportService();
export default bulkImportService;
