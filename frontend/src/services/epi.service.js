import api from './api';

// Equipment functions
export const getAllEquipment = async () => {
  try {
    const response = await api.get('/epis/equipment');
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch equipment';
  }
};

export const getEquipmentById = async (id) => {
  try {
    const response = await api.get(`/epis/equipment/${id}`);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch equipment';
  }
};

export const createEquipment = async (equipmentData) => {
  try {
    const response = await api.post('/epis/equipment', equipmentData);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to create equipment';
  }
};

export const updateEquipment = async (id, equipmentData) => {
  try {
    const response = await api.put(`/epis/equipment/${id}`, equipmentData);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to update equipment';
  }
};

export const deleteEquipment = async (id) => {
  try {
    const response = await api.delete(`/epis/equipment/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to delete equipment';
  }
};

// Delivery functions
export const registerDelivery = async (deliveryData) => {
  try {
    // Log removido por segurança
    const response = await api.post('/epis/delivery', deliveryData);
    // Log removido por segurança - response data exposure;
    return response.data.data;
  } catch (error) {
    // Log removido por segurança

    // Tratamento específico dos erros de validação
    if (error.response?.data?.errors) {
      // Log removido por segurança
    }

    throw error.response?.data?.message || error.message || 'Failed to register delivery';
  }
};

// Alias for createDelivery (same as registerDelivery)
export const createDelivery = registerDelivery;

export const getEmployeeDeliveries = async (employeeId) => {
  try {
    const response = await api.get(`/epis/delivery/employee/${employeeId}`);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch deliveries';
  }
};

export const updateDelivery = async (id, deliveryData) => {
  try {
    const response = await api.put(`/epis/delivery/${id}`, deliveryData);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to update delivery';
  }
};