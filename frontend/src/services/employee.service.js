import api from './api';

export const getAllEmployees = async (unitId = null) => {
  try {
    const params = {};
    if (unitId) {
      params.unitId = unitId;
    }

    const response = await api.get('/employees', { params });
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch employees';
  }
};

export const getEmployeeById = async (id) => {
  try {
    const response = await api.get(`/employees/${id}`);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch employee';
  }
};

export const createEmployee = async (employeeData) => {
  try {
    // Log removido por segurança
    // Debug log removido por segurança;
    // Debug log removido por segurança;
    // Debug log removido por segurança;

    // Log removido por segurança
    const response = await api.post('/employees', employeeData);

    // Log removido por segurança - response data exposure;
    // Log removido por segurança
    // Retornar resposta completa incluindo informações do email
    return {
      employee: response.data.data,
      emailConfirmation: response.data.emailConfirmation
    };
  } catch (error) {
    // Log removido por segurança
    throw error.response?.data?.message || error.message || 'Failed to create employee';
  }
};

export const updateEmployee = async (id, employeeData) => {
  try {
    const response = await api.put(`/employees/${id}`, employeeData);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to update employee';
  }
};

export const deleteEmployee = async (id) => {
  try {
    const response = await api.delete(`/employees/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to delete employee';
  }
};

// Apply automatic EPI delivery for existing employees
export const applyAutoEPIDelivery = async () => {
  try {
    const response = await api.post('/employees/apply-auto-epi-delivery');
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to apply automatic EPI delivery';
  }
};

export const getEmployeeHistory = async (id) => {
  try {
    const response = await api.get(`/employees/${id}/history`);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch employee history';
  }
};

// Export default para compatibilidade
const employeeService = {
  getAll: getAllEmployees,
  getById: getEmployeeById,
  create: createEmployee,
  update: updateEmployee,
  delete: deleteEmployee,
  getHistory: getEmployeeHistory
};

export default employeeService;