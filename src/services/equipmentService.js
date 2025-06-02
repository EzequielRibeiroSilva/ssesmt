import api from './api';

// Buscar todos os EPIs da empresa
export const getEquipments = async () => {
  try {
    const response = await api.get('/equipment');
    return response.data;
  } catch (error) {
    console.error('Erro ao buscar EPIs:', error);
    throw error;
  }
};

// Buscar EPI por ID
export const getEquipmentById = async (id) => {
  try {
    const response = await api.get(`/equipment/${id}`);
    return response.data;
  } catch (error) {
    console.error('Erro ao buscar EPI:', error);
    throw error;
  }
};

// Criar novo EPI
export const createEquipment = async (equipmentData) => {
  try {
    const response = await api.post('/equipment', equipmentData);
    return response.data;
  } catch (error) {
    console.error('Erro ao criar EPI:', error);
    throw error;
  }
};

// Atualizar EPI
export const updateEquipment = async (id, equipmentData) => {
  try {
    const response = await api.put(`/equipment/${id}`, equipmentData);
    return response.data;
  } catch (error) {
    console.error('Erro ao atualizar EPI:', error);
    throw error;
  }
};

// Excluir EPI
export const deleteEquipment = async (id) => {
  try {
    const response = await api.delete(`/equipment/${id}`);
    return response.data;
  } catch (error) {
    console.error('Erro ao excluir EPI:', error);
    throw error;
  }
};

// Buscar EPIs com filtros
export const searchEquipments = async (filters) => {
  try {
    const params = new URLSearchParams();
    
    if (filters.ca) params.append('ca', filters.ca);
    if (filters.description) params.append('description', filters.description);
    if (filters.protectionType) params.append('protectionType', filters.protectionType);
    
    const response = await api.get(`/equipment/search?${params.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Erro ao buscar EPIs com filtros:', error);
    throw error;
  }
};
