import axios from 'axios';
import secureStorage from '../utils/secureStorage';
import { config } from '../../env-config.js';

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

    // Log detalhado apenas se DEBUG_SST=true
    if (import.meta.env.VITE_DEBUG_SST === 'true') {
      console.groupCollapsed(`➡️ ${config.method?.toUpperCase()} ${config.url} [${id}]`);
      console.log('headers', config.headers);
      console.log('data', config.data);
      console.groupEnd();
    }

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
  console.log(`🔧 [API] PGR Modal loading: ${status}`);
};

// ✅ CORREÇÃO EMERGENCIAL: Função para controlar interceptor durante modal PCMSO
export const setPCMSOModalLoading = (status) => {
  isLoadingPCMSOModal = status;
  console.log(`🔧 [API] PCMSO Modal loading: ${status}`);
};

// Add a response interceptor to handle token expiration
api.interceptors.response.use(
  (response) => {
    // Log detalhado apenas se DEBUG_SST=true
    const requestId = response.config.headers['x-request-id'];
    if (import.meta.env.VITE_DEBUG_SST === 'true') {
      console.groupCollapsed(`⬅️ ${response.config.method?.toUpperCase()} ${response.config.url} [${response.status}] [${requestId}]`);
      console.log('data', response.data);
      console.groupEnd();
    }
    return response;
  },
  async (error) => {
    // Log detalhado apenas se DEBUG_SST=true
    const requestId = error.config?.headers['x-request-id'];
    if (import.meta.env.VITE_DEBUG_SST === 'true') {
      console.groupCollapsed(`❌ ${error.config?.method?.toUpperCase()} ${error.config?.url} [${error.response?.status}] [${requestId}]`);
      console.log('request data', error.config?.data);
      console.log('response data', error.response?.data);
      console.groupEnd();
    }
    const originalRequest = error.config;

    // Se estamos fazendo logout, não tentar renovar tokens
    if (isLoggingOut) {
      return Promise.reject(error);
    }

    // ✅ CORREÇÃO EMERGENCIAL: Se estamos carregando modal PGR, não tentar renovar
    if (isLoadingPGRModal) {
      console.warn('⚠️ [INTERCEPTOR] Modal PGR carregando - ignorando erro 401 para evitar logout');
      return Promise.reject(error);
    }

    // ✅ CORREÇÃO EMERGENCIAL: Se estamos carregando modal PCMSO, não tentar renovar
    if (isLoadingPCMSOModal) {
      console.warn('⚠️ [INTERCEPTOR] Modal PCMSO carregando - ignorando erro 401 para evitar logout');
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
      console.warn(`🔍 [INTERCEPTOR] 401 detectado em ${originalRequest.method?.toUpperCase()} ${originalRequest.url}`);
      console.warn(`🔍 [INTERCEPTOR] Request ID: ${requestId}`);
      console.warn(`🔍 [INTERCEPTOR] Tentativas de refresh: ${refreshAttempts + 1}/${MAX_REFRESH_ATTEMPTS}`);

      // ✅ CORREÇÃO EMERGENCIAL: Proteção especial para endpoints do modal PGR
      const isModalRequest = originalRequest.url?.includes('/functions') ||
                            originalRequest.url?.includes('/sectors') ||
                            originalRequest.url?.includes('/epis/equipment') ||
                            originalRequest.url?.includes('/pgr/risks');

      // ✅ CORREÇÃO EMERGENCIAL: Proteção especial para endpoints do PCMSO
      const isPCMSORequest = originalRequest.url?.includes('/pcmso') ||
                            originalRequest.url?.includes('/exam-types');

      if (isModalRequest) {
        console.warn(`⚠️ [INTERCEPTOR] Erro 401 em endpoint do modal PGR - NÃO fazendo refresh para evitar logout`);
        return Promise.reject(error);
      }

      if (isPCMSORequest) {
        console.warn(`⚠️ [INTERCEPTOR] Erro 401 em endpoint do PCMSO - NÃO fazendo refresh para evitar logout`);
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
        console.error("🚨 LOOP INFINITO DETECTADO! Forçando logout...");
        console.error(`🚨 [INTERCEPTOR] URL que causou loop: ${originalRequest.url}`);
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
          if (config.DEBUG) {
            console.warn("⚠️ Sem refresh token disponível - redirecionando para login");
          }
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
        // Log de erro apenas em desenvolvimento com detalhes
        if (config.DEBUG) {
          console.error("❌ Falha ao renovar token:", refreshError);
        } else {
          console.error("❌ Falha ao renovar token");
        }

        // ✅ CORREÇÃO CRÍTICA: NÃO limpar auth automaticamente
        // Apenas se for erro 401 ou 403 relacionado à autenticação
        if (refreshError.response?.status === 401 || refreshError.response?.status === 403) {
          console.warn("🚨 [INTERCEPTOR] Token refresh falhou com 401/403 - limpando auth");
          secureStorage.clearAuth();
        } else {
          console.warn("⚠️ [INTERCEPTOR] Erro de rede no refresh - mantendo auth");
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