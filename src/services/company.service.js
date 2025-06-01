import api from './api';

export const getCompanyInfo = async () => {
  try {
    const response = await api.get('/companies/info');
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch company info';
  }
};

export const updateCompanyInfo = async (companyData) => {
  try {
    const response = await api.put('/companies/info', companyData);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to update company info';
  }
};

// Master only functions
export const getAllCompanies = async () => {
  try {
    const response = await api.get('/companies');
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch companies';
  }
};

export const getCompanyById = async (id) => {
  try {
    const response = await api.get(`/companies/${id}`);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to fetch company';
  }
};

export const createCompany = async (companyData) => {
  try {
    const response = await api.post('/companies', companyData);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to create company';
  }
};

export const updateCompany = async (id, companyData) => {
  try {
    const response = await api.put(`/companies/${id}`, companyData);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to update company';
  }
};

export const deleteCompany = async (id) => {
  try {
    const response = await api.delete(`/companies/${id}`);
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Failed to delete company';
  }
};