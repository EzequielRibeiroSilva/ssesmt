import api from './api';

/**
 * Serviço para funcionalidades de Super Admin
 */

/**
 * Listar todos os usuários MASTER
 */
export const getAllMasterUsers = async () => {
  try {
    const response = await api.get('/super-admin/users');
    return response.data.data;
  } catch (error) {
    console.error('Erro ao buscar usuários MASTER:', error);
    throw error;
  }
};

/**
 * Criar novo usuário MASTER
 */
export const createMasterUser = async (userData) => {
  try {
    const response = await api.post('/super-admin/users', userData);
    return response.data.data;
  } catch (error) {
    console.error('Erro ao criar usuário MASTER:', error);
    throw error;
  }
};

/**
 * Atualizar usuário MASTER
 */
export const updateMasterUser = async (userId, userData) => {
  try {
    const response = await api.put(`/super-admin/users/${userId}`, userData);
    return response.data.data;
  } catch (error) {
    console.error('Erro ao atualizar usuário MASTER:', error);
    throw error;
  }
};

/**
 * Desativar usuário MASTER
 */
export const deactivateMasterUser = async (userId) => {
  try {
    const response = await api.delete(`/super-admin/users/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Erro ao desativar usuário MASTER:', error);
    throw error;
  }
};

/**
 * Verificar se o usuário atual é Super Admin
 */
export const isSuperAdmin = (email) => {
  const SUPER_ADMIN_EMAILS = [
    'eumandoadmin@ssesmt.com',
    'admincentral@ssesmt.com',
    'gestao.admin@ssesmt.com'
  ];
  return SUPER_ADMIN_EMAILS.includes(email);
};
