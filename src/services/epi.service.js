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
    console.log("🌐 registerDelivery - Enviando para API:", deliveryData);
    const response = await api.post('/epis/delivery', deliveryData);
    console.log("🌐 registerDelivery - Resposta da API:", response.data);
    return response.data.data;
  } catch (error) {
    console.error("🌐 registerDelivery - Erro na API:", error);
    console.error("🌐 registerDelivery - Detalhes do erro:", {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
      fullResponse: error.response
    });

    // Log específico dos erros de validação
    if (error.response?.data?.errors) {
      console.error("🌐 registerDelivery - Erros de validação:", error.response.data.errors);
      error.response.data.errors.forEach((validationError, index) => {
        console.error(`🌐 Erro ${index + 1}:`, {
          field: validationError.path || validationError.field,
          message: validationError.msg || validationError.message,
          value: validationError.value,
          location: validationError.location
        });
      });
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