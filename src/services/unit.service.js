import api from './api';

// Listar todas as unidades da empresa do usuário
export const getAllUnits = async () => {
  try {
    const response = await api.get('/units');
    return response.data.data;
  } catch (error) {
    console.error('Erro ao buscar unidades:', error);
    throw error;
  }
};

// Buscar unidade por ID
export const getUnitById = async (id) => {
  try {
    const response = await api.get(`/units/${id}`);
    return response.data.data;
  } catch (error) {
    console.error('Erro ao buscar unidade:', error);
    throw error;
  }
};

// Criar nova unidade
export const createUnit = async (unitData) => {
  try {
    const response = await api.post('/units', unitData);
    return response.data.data;
  } catch (error) {
    console.error('Erro ao criar unidade:', error);
    throw error;
  }
};

// Atualizar unidade
export const updateUnit = async (id, unitData) => {
  try {
    const response = await api.put(`/units/${id}`, unitData);
    return response.data.data;
  } catch (error) {
    console.error('Erro ao atualizar unidade:', error);
    throw error;
  }
};

// Deletar unidade
export const deleteUnit = async (id) => {
  try {
    const response = await api.delete(`/units/${id}`);
    return response.data;
  } catch (error) {
    console.error('Erro ao deletar unidade:', error);
    throw error;
  }
};

// Obter informações de limite do usuário
export const getUserLimitInfo = async () => {
  try {
    const response = await api.get('/units/limit-info');
    return response.data.data;
  } catch (error) {
    console.error('Erro ao buscar informações de limite:', error);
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
    console.error('Erro ao verificar limite de unidades:', error);
    throw error;
  }
};
