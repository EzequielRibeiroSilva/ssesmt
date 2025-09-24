import api from './api';

/**
 * Serviço otimizado para gerenciamento de treinamentos
 * Focado na nova interface centrada no colaborador
 */
export const trainingManagementService = {
  
  /**
   * Obter status consolidado de treinamentos por colaborador
   * Otimizado com filtro por unidade para performance
   */
  getEmployeesTrainingStatus: async (params = {}) => {
    try {
      // Usar a nova API de training-management
      const { unitId, ...otherParams } = params;
      if (!unitId) {
        throw new Error('unitId é obrigatório');
      }

      // Buscar colaboradores com treinamentos
      const employeesResponse = await api.get(`/training-management/employees/${unitId}`, {
        params: otherParams
      });

      // Buscar estatísticas
      const statsResponse = await api.get(`/training-management/stats/${unitId}`);

      return {
        data: employeesResponse.data.employees || [],
        pagination: employeesResponse.data.pagination || {},
        stats: statsResponse.data || {}
      };
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  },

  /**
   * Obter histórico completo de treinamentos de um colaborador específico
   */
  getEmployeeTrainingDeliveries: async (employeeId) => {
    try {
      const response = await api.get(`/training-deliveries/employee/${employeeId}`);
      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  },

  /**
   * Registrar novo treinamento para colaborador
   * Suporte a criação dinâmica de tipos de treinamento
   */
  registerTraining: async (data) => {
    try {
      // Se há arquivo de certificado, usar FormData
      if (data.certificate) {
        const formData = new FormData();
        
        // Adicionar todos os campos
        Object.keys(data).forEach(key => {
          if (key === 'certificate') {
            formData.append('certificate', data[key]);
          } else if (data[key] !== null && data[key] !== undefined) {
            formData.append(key, data[key]);
          }
        });

        const response = await api.post('/training-deliveries', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        return response.data;
      } else {
        const response = await api.post('/training-deliveries', data);
        return response.data;
      }
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  },

  /**
   * Obter URL para preview de certificado
   */
  getCertificatePreviewUrl: (deliveryId) => {
    return `/api/training-deliveries/${deliveryId}/preview`;
  },

  /**
   * Obter URL para download de certificado
   */
  getCertificateDownloadUrl: (deliveryId) => {
    return `/api/training-deliveries/${deliveryId}/certificate`;
  },

  /**
   * Buscar tipos de treinamento existentes
   * Para autocomplete e sugestões
   */
  getTrainingTypes: async (params = {}) => {
    try {
      // Usar a nova API de training-management
      const { unitId } = params;
      if (!unitId) {
        throw new Error('unitId é obrigatório');
      }

      const response = await api.get(`/training-management/training-types/${unitId}`);
      return {
        data: response.data || []
      };
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  },

  /**
   * Criar novo tipo de treinamento dinamicamente
   */
  createTrainingType: async (data) => {
    try {
      const response = await api.post('/trainings', data);
      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  },

  /**
   * Atualizar realização de treinamento
   */
  updateTrainingDelivery: async (id, data) => {
    try {
      // Se há arquivo de certificado, usar FormData
      if (data.certificate) {
        const formData = new FormData();
        
        Object.keys(data).forEach(key => {
          if (key === 'certificate') {
            formData.append('certificate', data[key]);
          } else if (data[key] !== null && data[key] !== undefined) {
            formData.append(key, data[key]);
          }
        });

        const response = await api.put(`/training-deliveries/${id}`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        return response.data;
      } else {
        const response = await api.put(`/training-deliveries/${id}`, data);
        return response.data;
      }
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  },

  /**
   * Cancelar realização de treinamento
   */
  cancelTrainingDelivery: async (id, reason = '') => {
    try {
      const response = await api.put(`/training-deliveries/${id}/cancel`, { reason });
      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  }
};

/**
 * Utilitários para treinamentos
 */
export const trainingUtils = {
  
  /**
   * Calcular status baseado na data de expiração
   */
  calculateStatus: (expirationDate) => {
    const now = new Date();
    const expiration = new Date(expirationDate);
    const daysUntilExpiration = Math.ceil((expiration - now) / (1000 * 60 * 60 * 24));
    
    if (daysUntilExpiration < 0) {
      return { status: 'expired', priority: 'critical', daysUntilExpiration };
    } else if (daysUntilExpiration <= 7) {
      return { status: 'expiring_soon', priority: 'high', daysUntilExpiration };
    } else if (daysUntilExpiration <= 30) {
      return { status: 'expiring_month', priority: 'medium', daysUntilExpiration };
    } else {
      return { status: 'active', priority: 'normal', daysUntilExpiration };
    }
  },

  /**
   * Obter cor do badge baseada no status
   */
  getStatusColor: (status) => {
    const colors = {
      active: 'bg-primary/10 text-primary border-primary/20',
      expiring_month: 'bg-yellow-50 text-yellow-700 border-yellow-200',
      expiring_soon: 'bg-orange-50 text-orange-700 border-orange-200',
      expired: 'bg-destructive/10 text-destructive border-destructive/20'
    };
    return colors[status] || 'bg-muted text-muted-foreground border-border';
  },

  /**
   * Obter texto do status
   */
  getStatusText: (status, daysUntilExpiration) => {
    switch (status) {
      case 'active':
        return `Válido por ${daysUntilExpiration} dias`;
      case 'expiring_month':
        return `Vence em ${daysUntilExpiration} dias`;
      case 'expiring_soon':
        return `Vence em ${daysUntilExpiration} dias`;
      case 'expired':
        return `Vencido há ${Math.abs(daysUntilExpiration)} dias`;
      default:
        return 'Status desconhecido';
    }
  },

  /**
   * Formatar data para exibição
   */
  formatDate: (date) => {
    return new Date(date).toLocaleDateString('pt-BR');
  },

  /**
   * Obter ícone baseado na categoria do treinamento
   */
  getCategoryIcon: (category) => {
    const icons = {
      'EPI': '🛡️',
      'SEGURANCA': '⚠️',
      'SAUDE': '🏥',
      'AMBIENTAL': '🌱',
      'OPERACIONAL': '⚙️',
      'OUTROS': '📋'
    };
    return icons[category] || '📋';
  },

  /**
   * Validar arquivo de certificado
   */
  validateCertificateFile: (file) => {
    const allowedTypes = [
      'application/pdf'
    ];

    const maxSize = 10 * 1024 * 1024; // 10MB

    if (!allowedTypes.includes(file.type)) {
      throw new Error('Apenas arquivos PDF são permitidos');
    }

    if (file.size > maxSize) {
      throw new Error('Arquivo muito grande. Tamanho máximo: 10MB');
    }

    return true;
  },

  /**
   * Marcar treinamento como renovado
   */
  markTrainingAsRenewed: async (trainingId, data) => {
    try {
      // Log removido por segurança
      const response = await api.put(`/training-deliveries/${trainingId}/mark-renewed`, data);

      // Log removido por segurança - response data exposure;
      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  },

  /**
   * Buscar cadeia de renovações de um treinamento
   */
  getTrainingRenewalChain: async (trainingId) => {
    try {
      // Debug log removido por segurança;

      const response = await api.get(`/training-deliveries/${trainingId}/renewal-chain`);

      // Log removido por segurança - response data exposure;
      return response.data;
    } catch (error) {
      // Log removido por segurança
throw error;
    }
  }
};

export default trainingManagementService;
