import axios from 'axios';
import secureStorage from '../utils/secureStorage';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

// Contador para detectar loops infinitos de refresh token
let refreshAttempts = 0;
const MAX_REFRESH_ATTEMPTS = 3;
const REFRESH_RESET_TIMEOUT = 60000; // 1 minuto

// Timer para resetar contador automaticamente
let resetTimer = null;

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true // Importante para cookies httpOnly
});

// Add a request interceptor to include the auth token in requests
api.interceptors.request.use(
  (config) => {
    // SEMPRE obter o token mais recente do storage
    const token = secureStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // CORREÇÃO CRÍTICA: Headers anti-cache apenas para requisições GET de dados
    if (config.method === 'get' && !config.url.includes('/auth/')) {
      config.headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
      config.headers['Pragma'] = 'no-cache';
      config.headers['Expires'] = '0';

      // Adicionar timestamp para forçar requisições únicas
      config.params = {
        ...config.params,
        _t: Date.now()
      };
    }

    // Log para debug em desenvolvimento
    if (process.env.NODE_ENV === 'development' && config.headers.Authorization) {
      console.log(`🔐 Requisição para ${config.url} com token:`, config.headers.Authorization.substring(0, 30) + "...");
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Add a response interceptor to handle token expiration
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // If the error is 401 and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      // CRÍTICO: Detectar loop infinito de refresh token
      refreshAttempts++;

      // Configurar timer para resetar contador
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        refreshAttempts = 0;
      }, REFRESH_RESET_TIMEOUT);

      if (refreshAttempts > MAX_REFRESH_ATTEMPTS) {
        console.error("🚨 LOOP INFINITO DETECTADO! Forçando logout...");
        secureStorage.clearAuth();
        window.location.href = '/';
        return Promise.reject(new Error('Loop infinito de refresh token detectado'));
      }

      // Log apenas em desenvolvimento
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔄 Token expirado, tentando refresh... (tentativa ${refreshAttempts}/${MAX_REFRESH_ATTEMPTS})`);
      }

      try {
        // Try to refresh the token
        const refreshToken = secureStorage.getRefreshToken();
        if (!refreshToken) {
          if (process.env.NODE_ENV === 'development') {
            console.warn("⚠️ Sem refresh token disponível");
          }
          // No refresh token, mas não força logout imediatamente
          // Deixa o AuthContext lidar com isso
          return Promise.reject(error);
        }

        const response = await axios.post(`${API_URL}/auth/refresh-token`, {
          refreshToken
        }, {
          withCredentials: true // Para receber novos cookies
        });

        const { accessToken, refreshToken: newRefreshToken, user } = response.data;

        // Store the new tokens usando o sistema seguro
        secureStorage.setTokens(accessToken, newRefreshToken);

        // Update user data if provided
        if (user) {
          secureStorage.setUser(user);
        }

        // CRÍTICO: Resetar contador de tentativas após sucesso
        refreshAttempts = 0;

        // Log apenas em desenvolvimento
        if (process.env.NODE_ENV === 'development') {
          console.log("✅ Token renovado com sucesso");
          console.log("🔄 Tentando novamente a requisição original:", originalRequest.url);
          console.log("🔑 Novo token:", accessToken.substring(0, 20) + "...");
        }

        // CRÍTICO: Garantir que o header seja atualizado com o novo token
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;

        // Remover flag de retry para evitar loops infinitos
        delete originalRequest._retry;

        // CRÍTICO: Usar 'api' em vez de 'axios' para garantir que passe pelos interceptadores
        return api(originalRequest);
      } catch (refreshError) {
        // Log de erro apenas em desenvolvimento com detalhes
        if (process.env.NODE_ENV === 'development') {
          console.error("❌ Falha ao renovar token:", refreshError);
        } else {
          console.error("❌ Falha ao renovar token");
        }

        // Se refresh falhar, limpa tokens mas NÃO força redirecionamento
        // Deixa o AuthContext lidar com o logout
        secureStorage.clearAuth();

        // Não força redirecionamento aqui - deixa o AuthContext decidir
        // window.location.href = '/';

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;