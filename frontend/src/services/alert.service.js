import api from './api';

export const getAllAlerts = async () => {
  try {
    const response = await api.get('/alerts');
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch alerts';
  }
};

export const getPendingAlerts = async (unitId = null, includeTypes = 'all') => {
  try {
    const params = {};
    if (unitId) {
      params.unitId = unitId;
    }
    if (includeTypes !== 'all') {
      params.includeTypes = includeTypes;
    }

    const response = await api.get('/alerts/pending', { params });
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch pending alerts';
  }
};

// 🆕 Buscar apenas alertas de PGR
export const getPendingPGRAlerts = async (unitId = null) => {
  try {
    const params = {};
    if (unitId) {
      params.unitId = unitId;
    }

    const response = await api.get('/alerts/pgr/pending', { params });
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch pending PGR alerts';
  }
};

// 🆕 Buscar estatísticas de alertas de PGR
export const getPGRAlertStats = async (unitId = null) => {
  try {
    const params = {};
    if (unitId) {
      params.unitId = unitId;
    }

    const response = await api.get('/alerts/pgr/stats', { params });
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch PGR alert stats';
  }
};

export const getAlertById = async (id) => {
  try {
    const response = await api.get(`/alerts/${id}`);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch alert';
  }
};

export const updateAlertStatus = async (id, status) => {
  try {
    const response = await api.put(`/alerts/${id}/status`, { status });
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to update alert status';
  }
};

export const deleteAlert = async (id) => {
  try {
    const response = await api.delete(`/alerts/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to delete alert';
  }
};