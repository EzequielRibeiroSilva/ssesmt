import api from './api';

const employeeEventService = {
  // Criar novo evento de colaborador
  createEvent: async (eventData) => {
    try {
      const response = await api.post('/employee-events', eventData);
      return response.data;
    } catch (error) {
      console.error('Erro ao criar evento:', error);
      throw error;
    }
  },

  // Buscar eventos de um colaborador específico
  getEmployeeEvents: async (employeeId) => {
    try {
      const response = await api.get(`/employee-events/employee/${employeeId}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar eventos do colaborador:', error);
      throw error;
    }
  },

  // Buscar todos os eventos (para auditoria)
  getAllEvents: async (filters = {}) => {
    try {
      const params = new URLSearchParams();
      
      if (filters.page) params.append('page', filters.page);
      if (filters.limit) params.append('limit', filters.limit);
      if (filters.eventType) params.append('eventType', filters.eventType);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);

      const response = await api.get(`/employee-events/all?${params.toString()}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar todos os eventos:', error);
      throw error;
    }
  },

  // Buscar estatísticas de eventos
  getEventStats: async (period = 30) => {
    try {
      const response = await api.get(`/employee-events/stats?period=${period}`);
      return response.data;
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error);
      throw error;
    }
  }
};

export default employeeEventService;
