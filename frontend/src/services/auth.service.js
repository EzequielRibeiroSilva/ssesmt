import api, { setLoggingOut } from './api';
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

// Flag para evitar múltiplas chamadas simultâneas de logout
let isLoggingOut = false;

export const logout = async () => {
  // Evitar múltiplas chamadas simultâneas
  if (isLoggingOut) {
    console.warn('Logout já em andamento, ignorando chamada duplicada');
    return;
  }

  isLoggingOut = true;

  try {
    // Marcar no interceptor que estamos fazendo logout
    setLoggingOut(true);

    // Limpar dados locais ANTES de fazer a requisição
    // Isso evita que interceptors tentem renovar tokens durante o logout
    secureStorage.clearAuth();

    // Tentar notificar o servidor sobre o logout
    // Usar timeout curto para não travar a interface
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 segundos timeout

    try {
      await api.post('/auth/logout', {}, {
        signal: controller.signal,
        timeout: 3000
      });
      clearTimeout(timeoutId);
    } catch (logoutError) {
      // Ignorar erros de logout do servidor - dados já foram limpos localmente
      console.warn('Erro ao notificar servidor sobre logout (ignorado):', logoutError.message);
    }

  } catch (error) {
    console.error('Erro durante logout:', error);
    // Garantir que dados sejam limpos mesmo em caso de erro
    secureStorage.clearAuth();
  } finally {
    isLoggingOut = false;
    setLoggingOut(false); // Resetar flag no interceptor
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