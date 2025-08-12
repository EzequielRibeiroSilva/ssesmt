import api from './api';

/**
 * Serviço para gerenciar renovações de treinamentos
 */
export const trainingRenewalService = {
  
  /**
   * Buscar treinamentos renováveis para um colaborador
   */
  getRenewableTrainings: async (employeeId) => {
    try {
      const response = await api.get(`/training-renewals/renewable/${employeeId}`);
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Erro ao buscar treinamentos renováveis:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Erro ao buscar treinamentos renováveis'
      };
    }
  },

  /**
   * Registrar renovação de treinamento
   */
  registerRenewal: async (renewalData) => {
    try {
      const response = await api.post('/training-renewals/register-renewal', renewalData);
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Erro ao registrar renovação:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Erro ao registrar renovação'
      };
    }
  },

  /**
   * Obter timeline de renovações de um treinamento
   */
  getTrainingTimeline: async (employeeId, trainingType) => {
    try {
      const response = await api.get(`/training-renewals/timeline/${employeeId}/${trainingType}`);
      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      console.error('Erro ao buscar timeline de treinamentos:', error);
      return {
        success: false,
        error: error.response?.data?.message || 'Erro ao buscar timeline de treinamentos'
      };
    }
  }
};

/**
 * Utilitários para renovações
 */
export const renewalUtils = {
  
  /**
   * Formatar dias vencidos
   */
  formatDaysExpired: (days) => {
    if (days === 1) return '1 dia';
    return `${days} dias`;
  },

  /**
   * Obter cor do status de renovação
   */
  getRenewalStatusColor: (status) => {
    const colors = {
      ativo: 'bg-primary/10 text-primary border-primary/20',
      vencido: 'bg-destructive/10 text-destructive border-destructive/20',
      renovado: 'bg-blue-50 text-blue-700 border-blue-200',
      cancelado: 'bg-muted text-muted-foreground border-border'
    };
    return colors[status] || 'bg-muted text-muted-foreground border-border';
  },

  /**
   * Obter texto do status de renovação
   */
  getRenewalStatusText: (status) => {
    const texts = {
      ativo: 'Ativo',
      vencido: 'Vencido',
      renovado: 'Renovado',
      cancelado: 'Cancelado'
    };
    return texts[status] || 'Desconhecido';
  },

  /**
   * Obter ícone do status de renovação
   */
  getRenewalStatusIcon: (status) => {
    const icons = {
      ativo: 'CheckCircle',
      vencido: 'XCircle',
      renovado: 'RotateCcw',
      cancelado: 'Ban'
    };
    return icons[status] || 'HelpCircle';
  },

  /**
   * Validar dados de renovação
   */
  validateRenewalData: (data) => {
    const errors = [];

    if (!data.employeeId) {
      errors.push('Colaborador é obrigatório');
    }

    if (!data.trainingId) {
      errors.push('Tipo de treinamento é obrigatório');
    }

    if (!data.renewsDeliveryId) {
      errors.push('Treinamento a ser renovado é obrigatório');
    }

    if (!data.trainingDate) {
      errors.push('Data do treinamento é obrigatória');
    } else {
      const trainingDate = new Date(data.trainingDate);
      const now = new Date();
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(now.getFullYear() - 1);

      if (trainingDate > now) {
        errors.push('Data do treinamento não pode ser futura');
      }

      if (trainingDate < oneYearAgo) {
        errors.push('Data do treinamento não pode ser anterior a 1 ano');
      }
    }

    if (!data.instructorName || data.instructorName.trim().length < 2) {
      errors.push('Nome do instrutor deve ter pelo menos 2 caracteres');
    }

    if (data.validityMonths && (data.validityMonths < 1 || data.validityMonths > 120)) {
      errors.push('Validade deve ser entre 1 e 120 meses');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
};

export default trainingRenewalService;
