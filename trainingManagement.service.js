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
      console.error('Erro ao buscar status de treinamentos:', error);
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
      console.error('Erro ao buscar histórico de treinamentos do colaborador:', error);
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
      console.error('Erro ao registrar treinamento:', error);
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
      console.error('Erro ao buscar tipos de treinamento:', error);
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
      console.error('Erro ao criar tipo de treinamento:', error);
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
      console.error('Erro ao atualizar treinamento:', error);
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
      console.error('Erro ao cancelar treinamento:', error);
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
   * Formatar data para exibição (CORREÇÃO CRÍTICA: evita problemas de timezone)
   */
  formatDate: (date) => {
    if (!date) return '-';

    // CORREÇÃO CRÍTICA: Sempre priorizar formato ISO string para evitar problemas de timezone
    if (typeof date === 'string') {
      // Formato ISO (YYYY-MM-DD) - conversão direta sem timezone
      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        const [year, month, day] = date.split('-');
        return `${day}/${month}/${year}`;
      }

      // Formato ISO com horário (YYYY-MM-DDTHH:mm:ss) - extrair apenas a data
      if (/^\d{4}-\d{2}-\d{2}T/.test(date)) {
        const [datePart] = date.split('T');
        const [year, month, day] = datePart.split('-');
        return `${day}/${month}/${year}`;
      }
    }

    // Fallback para Date objects (usar com cuidado devido a timezone)
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return '-';

    // CORREÇÃO: Usar UTC para evitar conversões de timezone
    const year = dateObj.getUTCFullYear();
    const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getUTCDate()).padStart(2, '0');

    return `${day}/${month}/${year}`;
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
      console.log('🔄 Marcando treinamento como renovado:', { trainingId, data });

      const response = await api.put(`/training-deliveries/${trainingId}/mark-renewed`, data);

      console.log('✅ Treinamento marcado como renovado:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Erro ao marcar treinamento como renovado:', error);
      throw error;
    }
  },

  /**
   * Buscar cadeia de renovações de um treinamento
   */
  getTrainingRenewalChain: async (trainingId) => {
    try {
      console.log('🔍 Buscando cadeia de renovações:', trainingId);

      const response = await api.get(`/training-deliveries/${trainingId}/renewal-chain`);

      console.log('✅ Cadeia de renovações encontrada:', response.data);
      return response.data;
    } catch (error) {
      console.error('❌ Erro ao buscar cadeia de renovações:', error);
      throw error;
    }
  }
};

export default trainingManagementService;
