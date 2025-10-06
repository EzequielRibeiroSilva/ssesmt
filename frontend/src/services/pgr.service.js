import api from './api';
import { secureLog } from '@/utils/secureLogger';

class PGRService {
  // Listar PGRs da unidade
  async getPGRsByUnit(unitId) {
    try {
      secureLog.api('GET', 'getPGRsByUnit', null, { unitId });

      // 🔧 VALIDAÇÃO MELHORADA
      if (!unitId || unitId === 'undefined' || unitId === 'null' || typeof unitId !== 'string') {
        secureLog.warn('ID da unidade inválido', { unitId });
        throw new Error('ID da unidade é obrigatório e deve ser válido');
      }

      const url = `/pgr/unit/${encodeURIComponent(unitId)}?_t=${Date.now()}`;
      secureLog.debug('Fazendo requisição para', { url });

      const response = await api.get(url);

      secureLog.success('PGRs da unidade carregados', {
        count: response.data?.data?.length || 0
      });

      return response.data;
    } catch (error) {
      secureLog.error('Erro ao buscar PGRs da unidade', error);
      throw error;
    }
  }

  // Método para buscar por empresa (fallback)
  async getPGRsByCompany(companyId) {
    try {
      secureLog.api('GET', 'getPGRsByCompany', null, { companyId });

      // 🔧 VALIDAÇÃO MELHORADA
      if (!companyId || companyId === 'undefined' || companyId === 'null' || typeof companyId !== 'string') {
        secureLog.warn('ID da empresa inválido', { companyId });
        throw new Error('ID da empresa é obrigatório e deve ser válido');
      }

      const url = `/pgr?companyId=${encodeURIComponent(companyId)}&_t=${Date.now()}`;
      secureLog.debug('Fazendo requisição para', { url });

      const response = await api.get(url);

      secureLog.success('PGRs da empresa carregados', {
        count: response.data?.data?.length || 0
      });

      return response.data;
    } catch (error) {
      secureLog.error('Erro ao buscar PGRs da empresa', error);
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
      secureLog.error('Erro ao criar PGR', error);
      throw error;
    }
  }

  // Atualizar PGR existente
  async updatePGR(pgrId, pgrData, documentFile = null) {
    try {
      secureLog.api('PUT', `updatePGR/${pgrId}`, null, {
        hasDocument: !!documentFile,
        dataKeys: Object.keys(pgrData)
      });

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

      secureLog.success('PGR atualizado com sucesso', { pgrId });
      return response.data;
    } catch (error) {
      secureLog.error('Erro ao atualizar PGR', error);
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
      secureLog.success('Riscos carregados', { count: response.data?.data?.length || 0 });
      return response.data;
    } catch (error) {
      secureLog.error('Erro ao carregar riscos', error);
      throw error;
    }
  }

  // Gerar identificador único para novo PGR
  async generateIdentifier() {
    try {
      secureLog.debug('Gerando identificador único para PGR');
      const response = await api.get('/pgr/generate-identifier');
      secureLog.success('Identificador gerado', { identifier: response.data?.data?.identifier });
      return response.data;
    } catch (error) {
      secureLog.error('Erro ao gerar identificador', error);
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
