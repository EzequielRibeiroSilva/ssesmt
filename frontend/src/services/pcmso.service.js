import api from './api';

class PCMSOService {
  /**
   * Criar novo PCMSO vinculado a um PGR
   */
  async createPCMSO(pcmsoData, documentFile = null) {
    try {
      const formData = new FormData();
      
      // Adicionar dados do PCMSO
      Object.keys(pcmsoData).forEach(key => {
        if (pcmsoData[key] !== null && pcmsoData[key] !== undefined) {
          if (Array.isArray(pcmsoData[key]) || typeof pcmsoData[key] === 'object') {
            formData.append(key, JSON.stringify(pcmsoData[key]));
          } else {
            formData.append(key, pcmsoData[key]);
          }
        }
      });

      // Adicionar arquivo se fornecido
      if (documentFile) {
        formData.append('documento', documentFile);
      }

      const response = await api.post('/pcmso', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao criar PCMSO:', error);
      throw error;
    }
  }

  /**
   * Buscar PCMSO por ID do PGR
   */
  async getPCMSOByPGR(pgrId) {
    try {
      console.log('🔍 [PCMSO SERVICE] Buscando PCMSO por PGR ID:', pgrId);

      if (!pgrId || pgrId === 'undefined' || pgrId === 'null') {
        throw new Error('ID do PGR é obrigatório');
      }

      const response = await api.get(`/pcmso/pgr/${pgrId}`);
      
      console.log('🔍 [PCMSO SERVICE] Resposta recebida:', {
        success: response.data?.success,
        hasData: !!response.data?.data,
        pcmsoId: response.data?.data?.id,
        pcmsoIdentificador: response.data?.data?.identificador
      });

      return response.data;
    } catch (error) {
      console.error('Erro ao buscar PCMSO por PGR:', error);
      throw error;
    }
  }

  /**
   * Buscar PCMSO por ID
   */
  async getPCMSOById(id) {
    try {
      console.log('🔍 [PCMSO SERVICE] Buscando PCMSO por ID:', id);

      const response = await api.get(`/pcmso/${id}`);
      
      console.log('🔍 [PCMSO SERVICE] PCMSO encontrado:', {
        success: response.data?.success,
        pcmsoId: response.data?.data?.id,
        pcmsoIdentificador: response.data?.data?.identificador,
        status: response.data?.data?.status
      });

      return response.data;
    } catch (error) {
      console.error('Erro ao buscar PCMSO:', error);
      throw error;
    }
  }

  /**
   * Listar PCMSOs por empresa
   */
  async getPCMSOsByCompany(companyId, filters = {}) {
    try {
      const params = new URLSearchParams();
      if (filters.page) params.append('page', filters.page);
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.status) params.append('status', filters.status);

      const response = await api.get(`/pcmso/company/${companyId}?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao listar PCMSOs por empresa:', error);
      throw error;
    }
  }

  /**
   * Listar PCMSOs por unidade
   */
  async getPCMSOsByUnit(unitId, filters = {}) {
    try {
      const params = new URLSearchParams();
      if (filters.page) params.append('page', filters.page);
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.status) params.append('status', filters.status);

      const response = await api.get(`/pcmso/unit/${unitId}?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao listar PCMSOs por unidade:', error);
      throw error;
    }
  }

  /**
   * Atualizar PCMSO
   */
  async updatePCMSO(id, pcmsoData, documentFile = null) {
    try {
      const formData = new FormData();
      
      // Adicionar dados do PCMSO
      Object.keys(pcmsoData).forEach(key => {
        if (pcmsoData[key] !== null && pcmsoData[key] !== undefined) {
          if (Array.isArray(pcmsoData[key]) || (typeof pcmsoData[key] === 'object' && key.includes('exams'))) {
            formData.append(key, JSON.stringify(pcmsoData[key]));
          } else {
            formData.append(key, pcmsoData[key]);
          }
        }
      });

      // Adicionar arquivo se fornecido
      if (documentFile) {
        formData.append('documento', documentFile);
      }

      const response = await api.put(`/pcmso/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao atualizar PCMSO:', error);
      throw error;
    }
  }

  /**
   * Excluir PCMSO
   */
  async deletePCMSO(id) {
    try {
      const response = await api.delete(`/pcmso/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao excluir PCMSO:', error);
      throw error;
    }
  }

  /**
   * Download do documento PCMSO
   */
  async downloadPCMSO(id) {
    try {
      const response = await api.get(`/pcmso/${id}/download`, {
        responseType: 'blob'
      });
      return response;
    } catch (error) {
      console.error('Erro ao fazer download do PCMSO:', error);
      throw error;
    }
  }

  /**
   * Gerar próximo identificador único para PCMSO
   */
  async generateIdentifier() {
    try {
      const response = await api.post('/pcmso/generate-identifier');
      return response.data;
    } catch (error) {
      console.error('Erro ao gerar identificador PCMSO:', error);
      throw error;
    }
  }

  /**
   * Buscar PCMSOs com alertas pendentes (vencendo/vencidos)
   */
  async getPendingAlerts(filters = {}) {
    try {
      const params = new URLSearchParams();
      if (filters.companyId) params.append('companyId', filters.companyId);
      if (filters.unitId) params.append('unitId', filters.unitId);

      const response = await api.get(`/pcmso/alerts/pending?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar alertas PCMSO:', error);
      throw error;
    }
  }

  /**
   * Verificar se PGR possui PCMSO vinculado
   */
  async checkPCMSOExists(pgrId) {
    try {
      const response = await this.getPCMSOByPGR(pgrId);
      return {
        exists: response.success && !!response.data,
        pcmso: response.data || null
      };
    } catch (error) {
      // Se erro 404, significa que não existe PCMSO
      if (error.response?.status === 404) {
        return {
          exists: false,
          pcmso: null
        };
      }
      throw error;
    }
  }

  /**
   * Validar dados do PCMSO antes do envio
   */
  validatePCMSOData(pcmsoData, isEditing = false) {
    const errors = [];

    // 🎯 CORREÇÃO: PGR só é obrigatório na criação, não na edição
    if (!isEditing && !pcmsoData.pgrId) {
      errors.push('PGR é obrigatório');
    }

    if (!pcmsoData.identificador) {
      errors.push('Identificador é obrigatório');
    }

    if (!pcmsoData.dataElaboracao) {
      errors.push('Data de elaboração é obrigatória');
    }

    if (!pcmsoData.dataValidade) {
      errors.push('Data de validade é obrigatória');
    }

    if (!pcmsoData.responsavelTecnico) {
      errors.push('Responsável técnico é obrigatório');
    }

    if (!pcmsoData.cargoResponsavel) {
      errors.push('Cargo do responsável é obrigatório');
    }

    if (!pcmsoData.crmResponsavel) {
      errors.push('CRM é obrigatório');
    }

    // Validar formato do CRM (aceitar apenas números ou formato completo)
    if (pcmsoData.crmResponsavel) {
      const crmPattern = /^(CRM\/[A-Z]{2}\s*\d+|\d+)$/;
      if (!crmPattern.test(pcmsoData.crmResponsavel.trim())) {
        errors.push('CRM deve conter apenas números ou estar no formato: CRM/UF 123456');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

export default new PCMSOService();
