import api from './api';

// Obter dados do perfil do usuário
export const getProfile = async () => {
  try {
    const response = await api.get('/profile');
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Erro ao buscar perfil';
  }
};

// Atualizar dados do perfil (exceto senha)
export const updateProfile = async (profileData) => {
  try {
    const response = await api.put('/profile', profileData);
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Erro ao atualizar perfil';
  }
};

// Atualizar senha
export const updatePassword = async (passwordData) => {
  try {
    const response = await api.put('/profile/password', passwordData);
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Erro ao atualizar senha';
  }
};

// Atualizar avatar via upload de arquivo
export const updateAvatar = async (file) => {
  try {
    const formData = new FormData();
    formData.append('avatar', file);

    const response = await api.put('/profile/avatar', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Erro ao atualizar avatar';
  }
};
