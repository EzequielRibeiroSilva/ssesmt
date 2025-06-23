import api from './api';

// Serviços para Treinamentos
export const trainingService = {
  // Listar todos os treinamentos
  getAll: async (params = {}) => {
    const response = await api.get('/trainings', { params });
    return response.data;
  },

  // Buscar treinamento por ID
  getById: async (id) => {
    const response = await api.get(`/trainings/${id}`);
    return response.data;
  },

  // Criar novo treinamento
  create: async (data) => {
    const response = await api.post('/trainings', data);
    return response.data;
  },

  // Atualizar treinamento
  update: async (id, data) => {
    const response = await api.put(`/trainings/${id}`, data);
    return response.data;
  },

  // Deletar treinamento
  delete: async (id) => {
    const response = await api.delete(`/trainings/${id}`);
    return response.data;
  }
};

// Serviços para Realizações de Treinamento
export const trainingDeliveryService = {
  // Listar todas as realizações
  getAll: async (params = {}) => {
    const response = await api.get('/training-deliveries', { params });
    return response.data;
  },

  // Buscar realizações por funcionário
  getByEmployee: async (employeeId, params = {}) => {
    const response = await api.get(`/training-deliveries/employee/${employeeId}`, { params });
    return response.data;
  },

  // Registrar nova realização
  create: async (data) => {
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
  },

  // Atualizar realização
  update: async (id, data) => {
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
  },

  // Download de certificado
  downloadCertificate: async (id) => {
    const response = await api.get(`/training-deliveries/${id}/certificate`, {
      responseType: 'blob',
    });
    return response;
  },

  // Cancelar realização
  cancel: async (id, reason) => {
    const response = await api.put(`/training-deliveries/${id}/cancel`, { reason });
    return response.data;
  }
};

// Serviços para Alertas de Treinamento
export const trainingAlertService = {
  // Listar todos os alertas
  getAll: async (params = {}) => {
    const response = await api.get('/training-alerts', { params });
    return response.data;
  },

  // Buscar alertas pendentes
  getPending: async (params = {}) => {
    const response = await api.get('/training-alerts/pending', { params });
    return response.data;
  },

  // Buscar alertas críticos
  getCritical: async (params = {}) => {
    const response = await api.get('/training-alerts/critical', { params });
    return response.data;
  },

  // Obter estatísticas
  getStats: async () => {
    const response = await api.get('/training-alerts/stats');
    return response.data;
  },

  // Resolver alerta
  resolve: async (id, reason) => {
    const response = await api.put(`/training-alerts/${id}/resolve`, { reason });
    return response.data;
  },

  // Gerar alertas manualmente
  generate: async () => {
    const response = await api.post('/training-alerts/generate');
    return response.data;
  }
};

// Utilitários
export const trainingUtils = {
  // Formatar categoria para exibição
  formatCategory: (category) => {
    const categories = {
      'EPI': 'EPI',
      'SEGURANCA': 'Segurança',
      'SAUDE': 'Saúde',
      'AMBIENTAL': 'Ambiental',
      'OPERACIONAL': 'Operacional',
      'OUTROS': 'Outros'
    };
    return categories[category] || category;
  },

  // Formatar status para exibição
  formatStatus: (status) => {
    const statuses = {
      'ativo': 'Ativo',
      'vencido': 'Vencido',
      'cancelado': 'Cancelado'
    };
    return statuses[status] || status;
  },

  // Formatar prioridade para exibição
  formatPriority: (priority) => {
    const priorities = {
      'low': 'Baixa',
      'medium': 'Média',
      'high': 'Alta',
      'critical': 'Crítica'
    };
    return priorities[priority] || priority;
  },

  // Calcular dias até vencimento
  getDaysUntilExpiration: (expirationDate) => {
    const today = new Date();
    const expiration = new Date(expirationDate);
    const diffTime = expiration - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  },

  // Obter variante do badge baseado no status
  getStatusBadgeVariant: (status) => {
    switch (status) {
      case 'ativo':
        return 'default';
      case 'vencido':
        return 'destructive';
      case 'cancelado':
        return 'secondary';
      default:
        return 'outline';
    }
  },

  // Obter variante do badge baseado na prioridade
  getPriorityBadgeVariant: (priority) => {
    switch (priority) {
      case 'critical':
        return 'destructive';
      case 'high':
        return 'destructive';
      case 'medium':
        return 'default';
      case 'low':
        return 'secondary';
      default:
        return 'outline';
    }
  },

  // Validar arquivo de certificado
  validateCertificateFile: (file) => {
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    const maxSize = 10 * 1024 * 1024; // 10MB

    if (!allowedTypes.includes(file.type)) {
      throw new Error('Tipo de arquivo não permitido. Use: PDF, JPEG, PNG, WebP, DOC ou DOCX');
    }

    if (file.size > maxSize) {
      throw new Error('Arquivo muito grande. Tamanho máximo: 10MB');
    }

    return true;
  }
};

export default {
  training: trainingService,
  delivery: trainingDeliveryService,
  alert: trainingAlertService,
  utils: trainingUtils
};
