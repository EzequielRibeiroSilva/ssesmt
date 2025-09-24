import axios from 'axios';
import secureStorage from '../utils/secureStorage';
import { config } from '../../env-config.js';
import { secureLog } from '../utils/secureLogger';

const API_URL = config.API_URL;

// Contador para detectar loops infinitos de refresh token
let refreshAttempts = 0;
const MAX_REFRESH_ATTEMPTS = 2; // Reduzido de 3 para 2
const REFRESH_RESET_TIMEOUT = 30000; // Reduzido para 30 segundos

// Timer para resetar contador automaticamente
let resetTimer = null;

// Flag para detectar se estamos em processo de logout
let isLoggingOut = false;

// ✅ CORREÇÃO EMERGENCIAL: Flag para desabilitar interceptor durante modal PGR
let isLoadingPGRModal = false;

// ✅ CORREÇÃO EMERGENCIAL: Flag para desabilitar interceptor durante modal PCMSO
let isLoadingPCMSOModal = false;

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
    // Gerar ID único para correlação
    const id = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substr(2, 9);
    (config.headers ||= {})['x-request-id'] = id;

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

    // Log removido por segurança

    // Log para debug em desenvolvimento
    if (config.DEBUG && config.headers.Authorization) {
      // Log removido para produção
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Função para marcar início de logout
export const setLoggingOut = (status) => {
  isLoggingOut = status;
};

// ✅ CORREÇÃO EMERGENCIAL: Função para controlar interceptor durante modal PGR
export const setPGRModalLoading = (status) => {
  isLoadingPGRModal = status;
  // Log removido por segurança
};

// ✅ CORREÇÃO EMERGENCIAL: Função para controlar interceptor durante modal PCMSO
export const setPCMSOModalLoading = (status) => {
  isLoadingPCMSOModal = status;
  // Log removido por segurança
};

// Add a response interceptor to handle token expiration
api.interceptors.response.use(
  (response) => {
    // Log removido por segurança
    const requestId = response.config.headers['x-request-id'];
    return response;
  },
  async (error) => {
    // Log removido por segurança
    const requestId = error.config?.headers['x-request-id'];
    const originalRequest = error.config;

    // Se estamos fazendo logout, não tentar renovar tokens
    if (isLoggingOut) {
      return Promise.reject(error);
    }

    // ✅ CORREÇÃO EMERGENCIAL: Se estamos carregando modal PGR, não tentar renovar
    if (isLoadingPGRModal) {
      // Log removido por segurança
return Promise.reject(error);
    }

    // ✅ CORREÇÃO EMERGENCIAL: Se estamos carregando modal PCMSO, não tentar renovar
    if (isLoadingPCMSOModal) {
      // Log removido por segurança
return Promise.reject(error);
    }

    // Se é uma requisição de logout, não tentar renovar
    if (originalRequest.url?.includes('/auth/logout')) {
      return Promise.reject(error);
    }

    // If the error is 401 and we haven't retried yet
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      // ✅ CORREÇÃO: Log detalhado para debug do logout
      // Log removido por segurança
// Log removido por segurança
// Log removido por segurança
// ✅ CORREÇÃO EMERGENCIAL: Proteção especial para endpoints do modal PGR
      const isModalRequest = originalRequest.url?.includes('/functions') ||
                            originalRequest.url?.includes('/sectors') ||
                            originalRequest.url?.includes('/epis/equipment') ||
                            originalRequest.url?.includes('/pgr/risks');

      // ✅ CORREÇÃO EMERGENCIAL: Proteção especial para endpoints do PCMSO
      const isPCMSORequest = originalRequest.url?.includes('/pcmso') ||
                            originalRequest.url?.includes('/exam-types');

      if (isModalRequest) {
        // Log removido por segurança
        return Promise.reject(error);
      }

      if (isPCMSORequest) {
        // Log removido por segurança
return Promise.reject(error);
      }

      // CRÍTICO: Detectar loop infinito de refresh token
      refreshAttempts++;

      // Configurar timer para resetar contador
      if (resetTimer) clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        refreshAttempts = 0;
      }, REFRESH_RESET_TIMEOUT);

      if (refreshAttempts > MAX_REFRESH_ATTEMPTS) {
        // Log removido por segurança
// Log removido por segurança
isLoggingOut = true; // Marcar que estamos fazendo logout
        secureStorage.clearAuth();
        window.location.href = '/';
        return Promise.reject(new Error('Loop infinito de refresh token detectado'));
      }

      // Log apenas em desenvolvimento
      if (config.DEBUG) {
        // Log removido para produção
      }

      try {
        // Try to refresh the token
        const refreshToken = secureStorage.getRefreshToken();
        if (!refreshToken) {
          secureLog.warn("Sem refresh token disponível - redirecionando para login");
          // Limpar tokens inválidos
          secureStorage.clearTokens();
          // Redirecionar para login
          window.location.href = '/login';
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
        if (config.DEBUG) {
          // Logs removidos para produção
        }

        // CRÍTICO: Garantir que o header seja atualizado com o novo token
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;

        // Remover flag de retry para evitar loops infinitos
        delete originalRequest._retry;

        // CRÍTICO: Usar 'api' em vez de 'axios' para garantir que passe pelos interceptadores
        return api(originalRequest);
      } catch (refreshError) {
        // Log seguro de erro de autenticação
        secureLog.error("Falha ao renovar token", refreshError);

        // ✅ CORREÇÃO CRÍTICA: NÃO limpar auth automaticamente
        // Apenas se for erro 401 ou 403 relacionado à autenticação
        if (refreshError.response?.status === 401 || refreshError.response?.status === 403) {
          // Log removido por segurança - token exposure;
          secureStorage.clearAuth();
        } else {
          // Log removido por segurança
        }

        // Não força redirecionamento aqui - deixa o AuthContext decidir
        // window.location.href = '/';

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;