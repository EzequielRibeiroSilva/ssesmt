import api from './api';
import secureStorage from '../utils/secureStorage';

export const login = async (email, password) => {
  try {
    const response = await api.post('/auth/login', { email, password });

    if (response.data.success) {
      // Armazenar tokens e dados do usuário de forma segura
      secureStorage.setTokens(response.data.accessToken, response.data.refreshToken);
      secureStorage.setUser(response.data.user);

      return response.data;
    }

    throw new Error(response.data.message || 'Login failed');
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Login failed';
  }
};

export const logout = async () => {
  try {
    await api.post('/auth/logout');
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    // Limpar dados armazenados de forma segura
    secureStorage.clearAuth();
  }
};

export const getCurrentUser = () => {
  return secureStorage.getUser();
};

export const isAuthenticated = () => {
  return !!localStorage.getItem('token');
};

export const sendPasswordResetEmail = async (email) => {
  try {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  } catch (error) {
    throw error.response?.data?.message || error.message || 'Password reset failed';
  }
};