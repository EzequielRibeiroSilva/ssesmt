import api from './api';

/**
 * Buscar planejamento de reposições por período
 */
export const getReplacementPlanning = async (filters) => {
  try {
    const params = new URLSearchParams();
    
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.unitId) params.append('unitId', filters.unitId);

    const response = await api.get(`/planning/replacements?${params.toString()}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Erro ao buscar planejamento de reposições';
  }
};

/**
 * Buscar cronograma de treinamentos por período
 */
export const getTrainingSchedule = async (filters) => {
  try {
    const params = new URLSearchParams();

    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.unitId) params.append('unitId', filters.unitId);

    const response = await api.get(`/alerts/training/schedule?${params.toString()}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Erro ao buscar cronograma de treinamentos';
  }
};

/**
 * Buscar cronograma de ASO por período
 */
export const getASOSchedule = async (filters) => {
  try {
    const params = new URLSearchParams();

    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.unitId) params.append('unitId', filters.unitId);

    const response = await api.get(`/alerts/aso/schedule?${params.toString()}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Erro ao buscar cronograma de ASO';
  }
};

/**
 * Exportar relatório de planejamento
 */
export const exportPlanningReport = async (filters, format = 'pdf') => {
  try {
    const params = new URLSearchParams({
      ...filters,
      format
    });

    const response = await api.get(`/planning/export?${params.toString()}`, {
      responseType: 'blob'
    });

    return response.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Erro ao exportar relatório';
  }
};

export default {
  getReplacementPlanning,
  getTrainingSchedule,
  getASOSchedule,
  exportPlanningReport
};
