import axios from 'axios';
import secureStorage from '../utils/secureStorage';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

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
    const token = secureStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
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

      // Log apenas em desenvolvimento
      if (process.env.NODE_ENV === 'development') {
        console.log("🔄 Token expirado, tentando refresh...");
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

        // Log apenas em desenvolvimento
        if (process.env.NODE_ENV === 'development') {
          console.log("✅ Token renovado com sucesso");
        }

        // Retry the original request with the new token
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return axios(originalRequest);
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