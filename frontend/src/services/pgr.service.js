import api from './api';

class PGRService {
  // Listar PGRs da unidade
  async getPGRsByUnit(unitId) {
    try {
      // 🔍 AUDITORIA LOG 5: Chamada API getPGRsByUnit
      // Debug log removido por segurança

      // 🔧 VALIDAÇÃO MELHORADA
      if (!unitId || unitId === 'undefined' || unitId === 'null' || typeof unitId !== 'string') {
        // Debug log removido por segurança;
        throw new Error('ID da unidade é obrigatório e deve ser válido');
      }

      const url = `/pgr/unit/${encodeURIComponent(unitId)}?_t=${Date.now()}`;
      // Debug log removido por segurança;

      const response = await api.get(url);

      // Log removido por segurança - response data exposure;

      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  }

  // Método para buscar por empresa (fallback)
  async getPGRsByCompany(companyId) {
    try {
      // 🔍 AUDITORIA LOG 5B: Chamada API getPGRsByCompany
      // Debug log removido por segurança

      // 🔧 VALIDAÇÃO MELHORADA
      if (!companyId || companyId === 'undefined' || companyId === 'null' || typeof companyId !== 'string') {
        // Debug log removido por segurança;
        throw new Error('ID da empresa é obrigatório e deve ser válido');
      }

      const url = `/pgr?companyId=${encodeURIComponent(companyId)}&_t=${Date.now()}`;
      // Debug log removido por segurança;

      const response = await api.get(url);

      // Log removido por segurança - response data exposure;

      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  }

  // Buscar PGR por ID
  async getPGRById(id) {
    try {
      // 🔍 AUDITORIA LOG 6: Chamada API getPGRById
      // Debug log removido por segurança

      const url = `/pgr/${id}`;
      // Debug log removido por segurança;

      const response = await api.get(url);

      // Log removido por segurança - response data exposure;

      return response.data;
    } catch (error) {
      // Log removido por segurança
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
      // Log removido por segurança
throw error;
    }
  }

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
      // Log removido por segurança
throw error;
    }
  }

  // Excluir PGR
  async deletePGR(id) {
    try {
      const response = await api.delete(`/pgr/${id}`);
      return response.data;
    } catch (error) {
      // Log removido por segurança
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
      // Log removido por segurança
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
      // Log removido por segurança
throw error;
    }
  }

  // Gerar identificador único para novo PGR
  async generateIdentifier() {
    try {
      const response = await api.get('/pgr/generate-identifier');
      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  }

  // Listar riscos agrupados por tipo
  async getRisksGroupedByType() {
    try {
      const response = await api.get('/pgr/risks/grouped');
      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  }

  // Listar tipos de risco disponíveis
  async getRiskTypes() {
    try {
      const response = await api.get('/pgr/risks/types');
      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  }

  // Criar novo risco
  async createRisk(riskData) {
    try {
      const response = await api.post('/pgr/risks', riskData);
      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  }

  // Atualizar risco
  async updateRisk(id, riskData) {
    try {
      const response = await api.put(`/pgr/risks/${id}`, riskData);
      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  }

  // Desativar risco
  async deleteRisk(id) {
    try {
      const response = await api.delete(`/pgr/risks/${id}`);
      return response.data;
    } catch (error) {
      // Log removido por segurança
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

  // Download do documento PGR
  async downloadPGR(id) {
    try {
      const response = await api.get(`/pgr/${id}/download`, {
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  }
}

export default new PGRService();
