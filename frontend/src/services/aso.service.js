import api from './api';

class ASOService {
  /**
   * Criar novo ASO para um colaborador
   */
  async createASO(asoData, documentFile = null) {
    try {
      const formData = new FormData();
      
      // Adicionar dados do ASO
      Object.keys(asoData).forEach(key => {
        if (asoData[key] !== null && asoData[key] !== undefined) {
          if (Array.isArray(asoData[key]) || typeof asoData[key] === 'object') {
            console.log(`🔍 [ASO SERVICE] Adicionando ${key} como JSON:`, JSON.stringify(asoData[key]));
            formData.append(key, JSON.stringify(asoData[key]));
          } else {
            console.log(`🔍 [ASO SERVICE] Adicionando ${key}:`, asoData[key]);
            formData.append(key, asoData[key]);
          }
        }
      });

      // Adicionar arquivo se fornecido
      if (documentFile) {
        formData.append('documento', documentFile);
      }

      const response = await api.post('/asos', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao criar ASO:', error);
      throw error;
    }
  }

  /**
   * Buscar ASOs de um colaborador
   */
  async getASOsByEmployee(employeeId, filters = {}) {
    try {
      console.log('🔍 [ASO SERVICE] Buscando ASOs por colaborador ID:', employeeId);

      if (!employeeId || employeeId === 'undefined' || employeeId === 'null') {
        throw new Error('ID do colaborador é obrigatório');
      }

      const params = new URLSearchParams();
      
      // Adicionar filtros se fornecidos
      if (filters.page) params.append('page', filters.page);
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.tipoASO) params.append('tipoASO', filters.tipoASO);
      if (filters.status) params.append('status', filters.status);
      if (filters.dataInicio) params.append('dataInicio', filters.dataInicio);
      if (filters.dataFim) params.append('dataFim', filters.dataFim);

      const queryString = params.toString();
      const url = `/asos/employee/${employeeId}${queryString ? `?${queryString}` : ''}`;

      const response = await api.get(url);
      
      console.log('✅ [ASO SERVICE] ASOs encontrados:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ [ASO SERVICE] Erro ao buscar ASOs:', error);
      throw error;
    }
  }

  /**
   * Buscar ASO por ID
   */
  async getASOById(asoId) {
    try {
      console.log('🔍 [ASO SERVICE] Buscando ASO por ID:', asoId);

      if (!asoId || asoId === 'undefined' || asoId === 'null') {
        throw new Error('ID do ASO é obrigatório');
      }

      const response = await api.get(`/asos/${asoId}`);
      
      console.log('✅ [ASO SERVICE] ASO encontrado:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ [ASO SERVICE] Erro ao buscar ASO:', error);
      throw error;
    }
  }

  /**
   * Buscar exames previstos do PCMSO para um colaborador
   */
  async getExamsFromPCMSO(employeeId) {
    try {
      console.log('🔍 [ASO SERVICE] Buscando exames do PCMSO para colaborador:', employeeId);

      if (!employeeId || employeeId === 'undefined' || employeeId === 'null') {
        throw new Error('ID do colaborador é obrigatório');
      }

      const response = await api.get(`/asos/employee/${employeeId}/pcmso-exams`);
      
      console.log('✅ [ASO SERVICE] Exames do PCMSO encontrados:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ [ASO SERVICE] Erro ao buscar exames do PCMSO:', error);
      throw error;
    }
  }

  /**
   * Download do documento ASO (retorna dados para processamento manual)
   */
  async downloadASO(asoId) {
    try {
      console.log('📥 [ASO SERVICE] Fazendo download do ASO:', asoId);

      if (!asoId || asoId === 'undefined' || asoId === 'null') {
        throw new Error('ID do ASO é obrigatório');
      }

      const response = await api.get(`/asos/${asoId}/download`, {
        responseType: 'blob',
      });

      // Extrair nome do arquivo do header
      const contentDisposition = response.headers['content-disposition'];
      let filename = 'aso.pdf';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      console.log('✅ [ASO SERVICE] Download realizado com sucesso');
      return {
        success: true,
        data: response.data,
        filename,
        headers: response.headers
      };
    } catch (error) {
      console.error('❌ [ASO SERVICE] Erro ao fazer download:', error);
      throw error;
    }
  }

  /**
   * Download direto do documento ASO (download automático)
   */
  async downloadASODirect(asoId) {
    try {
      const response = await this.downloadASO(asoId);

      if (response.success) {
        // Criar URL para download
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', response.filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
      }

      return response;
    } catch (error) {
      console.error('❌ [ASO SERVICE] Erro ao fazer download direto:', error);
      throw error;
    }
  }

  /**
   * Gerar próximo identificador
   */
  async generateIdentifier() {
    try {
      console.log('🔢 [ASO SERVICE] Gerando próximo identificador');

      const response = await api.get('/asos/generate-identifier');
      
      console.log('✅ [ASO SERVICE] Identificador gerado:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ [ASO SERVICE] Erro ao gerar identificador:', error);
      throw error;
    }
  }

  /**
   * Atualizar ASO
   */
  async updateASO(asoId, asoData, documentFile = null) {
    try {
      console.log('🔄 [ASO SERVICE] Atualizando ASO:', asoId);

      const formData = new FormData();
      
      // Adicionar dados do ASO
      Object.keys(asoData).forEach(key => {
        if (asoData[key] !== null && asoData[key] !== undefined) {
          if (Array.isArray(asoData[key]) || typeof asoData[key] === 'object') {
            formData.append(key, JSON.stringify(asoData[key]));
          } else {
            formData.append(key, asoData[key]);
          }
        }
      });

      // Adicionar arquivo se fornecido
      if (documentFile) {
        formData.append('documento', documentFile);
      }

      const response = await api.put(`/asos/${asoId}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      console.log('✅ [ASO SERVICE] ASO atualizado com sucesso');
      return response.data;
    } catch (error) {
      console.error('❌ [ASO SERVICE] Erro ao atualizar ASO:', error);
      throw error;
    }
  }

  /**
   * Excluir ASO
   */
  async deleteASO(asoId) {
    try {
      console.log('🗑️ [ASO SERVICE] Excluindo ASO:', asoId);

      if (!asoId || asoId === 'undefined' || asoId === 'null') {
        throw new Error('ID do ASO é obrigatório');
      }

      const response = await api.delete(`/asos/${asoId}`);
      
      console.log('✅ [ASO SERVICE] ASO excluído com sucesso');
      return response.data;
    } catch (error) {
      console.error('❌ [ASO SERVICE] Erro ao excluir ASO:', error);
      throw error;
    }
  }

  /**
   * Buscar tipos de ASO disponíveis
   */
  getTiposASO() {
    return [
      { value: 'admissional', label: 'Admissional', description: 'Exame de admissão' },
      { value: 'periodico', label: 'Periódico', description: 'Exame periódico de rotina' },
      { value: 'retorno_trabalho', label: 'Retorno ao Trabalho', description: 'Após afastamento' },
      { value: 'mudanca_funcao', label: 'Mudança de Função', description: 'Ao trocar de cargo/setor' },
      { value: 'demissional', label: 'Demissional', description: 'Exame de saída' }
    ];
  }

  /**
   * Buscar status de ASO disponíveis
   */
  getStatusASO() {
    return [
      { value: 'ativo', label: 'Ativo', color: 'green' },
      { value: 'vencendo', label: 'Vencendo', color: 'yellow' },
      { value: 'vencido', label: 'Vencido', color: 'red' },
      { value: 'cancelado', label: 'Cancelado', color: 'gray' }
    ];
  }

  /**
   * Buscar resultados de ASO disponíveis
   */
  getResultadosASO() {
    return [
      { value: 'apto', label: 'Apto', description: 'Colaborador apto para a função' },
      { value: 'inapto', label: 'Inapto', description: 'Colaborador inapto para a função' },
      { value: 'apto_com_restricoes', label: 'Apto com Restrições', description: 'Apto com limitações específicas' }
    ];
  }
}

export default new ASOService();
