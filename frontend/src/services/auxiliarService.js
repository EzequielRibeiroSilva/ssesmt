import api from './api';

/**
 * Serviço para gerenciamento de auxiliares
 */

// Funções para usuários Common (técnicos)
export const getAllAuxiliares = async () => {
  try {
    const response = await api.get('/auxiliares');
    return response.data.data || [];
  } catch (error) {
    // Log removido por segurança
throw new Error(error.response?.data?.message || 'Erro ao buscar auxiliares');
  }
};

export const getAuxiliarById = async (id) => {
  try {
    const response = await api.get(`/auxiliares/${id}`);
    return response.data.data;
  } catch (error) {
    // Log removido por segurança
throw new Error(error.response?.data?.message || 'Erro ao buscar auxiliar');
  }
};

export const createAuxiliar = async (auxiliarData) => {
  try {
    const response = await api.post('/auxiliares', auxiliarData);
    return response.data.data;
  } catch (error) {
    // Log removido por segurança
throw new Error(error.response?.data?.message || 'Erro ao criar auxiliar');
  }
};

export const updateAuxiliarUnits = async (auxiliarId, unitIds) => {
  try {
    const response = await api.put(`/auxiliares/${auxiliarId}/units`, { unitIds });
    return response.data.data;
  } catch (error) {
    // Log removido por segurança
throw new Error(error.response?.data?.message || 'Erro ao atualizar unidades do auxiliar');
  }
};

export const toggleAuxiliarStatus = async (auxiliarId) => {
  try {
    const response = await api.patch(`/auxiliares/${auxiliarId}/status`);
    return response.data.data;
  } catch (error) {
    // Log removido por segurança
throw new Error(error.response?.data?.message || 'Erro ao alterar status do auxiliar');
  }
};

// Funções para usuários Auxiliar
export const getMyUnits = async () => {
  try {
    const response = await api.get('/auxiliares/my/units');
    return response.data.data || [];
  } catch (error) {
    // Log removido por segurança
throw new Error(error.response?.data?.message || 'Erro ao buscar minhas unidades');
  }
};

export const getMyPermissions = async () => {
  try {
    const response = await api.get('/auxiliares/my/permissions');
    return response.data.data;
  } catch (error) {
    // Log removido por segurança
throw new Error(error.response?.data?.message || 'Erro ao buscar minhas permissões');
  }
};

// Função utilitária para verificar se usuário pode gerenciar auxiliares
export const canManageAuxiliares = (userType) => {
  return userType === 'common';
};

// Função utilitária para verificar se usuário é auxiliar
export const isAuxiliar = (userType) => {
  return userType === 'auxiliar';
};
