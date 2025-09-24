import api from './api';

// Listar todas as unidades da empresa do usuário
export const getAllUnits = async () => {
  try {
    const response = await api.get('/units');
    return response.data.data;
  } catch (error) {
    // Log removido por segurança
    throw error;
  }
};

// Buscar unidade por ID
export const getUnitById = async (id) => {
  try {
    const response = await api.get(`/units/${id}`);
    return response.data.data;
  } catch (error) {
    // Log removido por segurança
    throw error;
  }
};

// Criar nova unidade
export const createUnit = async (unitData) => {
  try {
    const response = await api.post('/units', unitData);
    return response.data.data;
  } catch (error) {
    // Log removido por segurança
    throw error;
  }
};

// Atualizar unidade
export const updateUnit = async (id, unitData) => {
  try {
    const response = await api.put(`/units/${id}`, unitData);
    return response.data.data;
  } catch (error) {
    // Log removido por segurança
    throw error;
  }
};

// Deletar unidade
export const deleteUnit = async (id) => {
  try {
    const response = await api.delete(`/units/${id}`);
    return response.data;
  } catch (error) {
    // Log removido por segurança
    throw error;
  }
};

// Obter informações de limite do usuário
export const getUserLimitInfo = async () => {
  try {
    const response = await api.get('/units/limit-info');
    return response.data.data;
  } catch (error) {
    // Log removido por segurança
    throw error;
  }
};

// Verificar se usuário pode criar mais unidades (mantido para compatibilidade)
export const checkUnitLimit = async () => {
  try {
    const limitInfo = await getUserLimitInfo();

    return {
      currentUnits: limitInfo.currentUnits,
      maxUnits: limitInfo.maxUnits,
      canCreateMore: limitInfo.canCreateMore,
      accountType: limitInfo.accountType
    };
  } catch (error) {
    // Log removido por segurança
    throw error;
  }
};
