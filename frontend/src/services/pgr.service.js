import api from './api';

class PGRService {
  // Listar PGRs da empresa
  async getPGRsByCompany(companyId) {
    try {
      const response = await api.get(`/pgr?companyId=${companyId}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar PGRs:', error);
      throw error;
    }
  }

  // Buscar PGR por ID
  async getPGRById(id) {
    try {
      const response = await api.get(`/pgr/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar PGR:', error);
      throw error;
    }
  }

  // Criar novo PGR
  async createPGR(pgrData, documentFile = null) {
    try {
      const formData = new FormData();
      
      // Adicionar dados do PGR
      Object.keys(pgrData).forEach(key => {
        if (pgrData[key] !== null && pgrData[key] !== undefined) {
          if (Array.isArray(pgrData[key])) {
            formData.append(key, JSON.stringify(pgrData[key]));
          } else {
            formData.append(key, pgrData[key]);
          }
        }
      });

      // Adicionar arquivo se fornecido
      if (documentFile) {
        formData.append('documento', documentFile);
      }

      const response = await api.post('/pgr', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao criar PGR:', error);
      throw error;
    }
  },

  // Atualizar PGR existente
  async updatePGR(pgrId, pgrData, documentFile = null) {
    try {
      const formData = new FormData();

      // Adicionar dados do PGR
      Object.keys(pgrData).forEach(key => {
        if (pgrData[key] !== null && pgrData[key] !== undefined) {
          if (Array.isArray(pgrData[key])) {
            formData.append(key, JSON.stringify(pgrData[key]));
          } else {
            formData.append(key, pgrData[key]);
          }
        }
      });

      // Adicionar arquivo se fornecido (opcional na edição)
      if (documentFile) {
        formData.append('documento', documentFile);
      }

      const response = await api.put(`/pgr/${pgrId}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao atualizar PGR:', error);
      throw error;
    }
  }

  // Atualizar PGR (edição limitada)
  async updatePGR(id, updateData, documentFile = null) {
    try {
      const formData = new FormData();
      
      // Adicionar dados de atualização
      Object.keys(updateData).forEach(key => {
        if (updateData[key] !== null && updateData[key] !== undefined) {
          if (Array.isArray(updateData[key])) {
            formData.append(key, JSON.stringify(updateData[key]));
          } else {
            formData.append(key, updateData[key]);
          }
        }
      });

      // Adicionar arquivo se fornecido
      if (documentFile) {
        formData.append('documento', documentFile);
      }

      const response = await api.put(`/pgr/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Erro ao atualizar PGR:', error);
      throw error;
    }
  }

  // Excluir PGR
  async deletePGR(id) {
    try {
      const response = await api.delete(`/pgr/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao excluir PGR:', error);
      throw error;
    }
  }

  // Download do documento
  async downloadDocument(id) {
    try {
      const response = await api.get(`/pgr/${id}/download`, {
        responseType: 'blob',
      });
      return response;
    } catch (error) {
      console.error('Erro ao fazer download:', error);
      throw error;
    }
  }

  // Listar todos os riscos
  async getAllRisks(filters = {}) {
    try {
      const params = new URLSearchParams();
      if (filters.tipo) params.append('tipo', filters.tipo);
      if (filters.search) params.append('search', filters.search);

      const response = await api.get(`/pgr/risks/all?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar riscos:', error);
      throw error;
    }
  }

  // Listar riscos agrupados por tipo
  async getRisksGroupedByType() {
    try {
      const response = await api.get('/pgr/risks/grouped');
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar riscos agrupados:', error);
      throw error;
    }
  }

  // Listar tipos de risco disponíveis
  async getRiskTypes() {
    try {
      const response = await api.get('/pgr/risks/types');
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar tipos de risco:', error);
      throw error;
    }
  }

  // Criar novo risco
  async createRisk(riskData) {
    try {
      const response = await api.post('/pgr/risks', riskData);
      return response.data;
    } catch (error) {
      console.error('Erro ao criar risco:', error);
      throw error;
    }
  }

  // Atualizar risco
  async updateRisk(id, riskData) {
    try {
      const response = await api.put(`/pgr/risks/${id}`, riskData);
      return response.data;
    } catch (error) {
      console.error('Erro ao atualizar risco:', error);
      throw error;
    }
  }

  // Desativar risco
  async deleteRisk(id) {
    try {
      const response = await api.delete(`/pgr/risks/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao desativar risco:', error);
      throw error;
    }
  }

  // Utilitários para status
  getStatusInfo(status) {
    const statusMap = {
      ativo: {
        label: 'Ativo',
        color: 'text-green-600',
        bgColor: 'bg-green-100',
        icon: '✅'
      },
      vencendo: {
        label: 'Vencendo',
        color: 'text-yellow-600',
        bgColor: 'bg-yellow-100',
        icon: '⚠️'
      },
      vencido: {
        label: 'Vencido',
        color: 'text-red-600',
        bgColor: 'bg-red-100',
        icon: '❌'
      }
    };

    return statusMap[status] || statusMap.ativo;
  }

  // Calcular dias até vencimento
  getDaysUntilExpiration(dataValidade) {
    const hoje = new Date();
    const validade = new Date(dataValidade);
    const diffTime = validade - hoje;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  }

  // Formatar data para exibição
  formatDate(date) {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('pt-BR');
  }

  // Validar dados do PGR
  validatePGRData(data) {
    const errors = [];

    if (!data.companyId) {
      errors.push('Empresa é obrigatória');
    }

    if (!data.dataElaboracao) {
      errors.push('Data de elaboração é obrigatória');
    }

    if (!data.dataValidade) {
      errors.push('Data de validade é obrigatória');
    }

    if (!data.responsavelTecnico) {
      errors.push('Responsável técnico é obrigatório');
    }

    if (!data.cargoResponsavel) {
      errors.push('Cargo do responsável é obrigatório');
    }

    // Validar se data de validade é posterior à data de elaboração
    if (data.dataElaboracao && data.dataValidade) {
      const elaboracao = new Date(data.dataElaboracao);
      const validade = new Date(data.dataValidade);
      
      if (validade <= elaboracao) {
        errors.push('Data de validade deve ser posterior à data de elaboração');
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

export default new PGRService();
