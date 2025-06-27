/**
 * Configuração de ambiente para o frontend SSESMT
 * Este arquivo centraliza as configurações de ambiente
 */

// Detectar o ambiente atual
const isDevelopment = import.meta.env.MODE === 'development' || import.meta.env.DEV;
const isProduction = import.meta.env.MODE === 'production' || import.meta.env.PROD;

// URLs base para diferentes ambientes
const API_URLS = {
  development: 'http://localhost:5001/api',
  production: 'http://147.93.146.61:5001/api',
  local: 'http://localhost:5001/api',
  server: 'http://147.93.146.61:5001/api'
};

// Configuração principal
export const config = {
  // URL da API baseada no ambiente
  API_URL: import.meta.env.VITE_API_URL || API_URLS[import.meta.env.MODE] || API_URLS.development,
  
  // Configurações de ambiente
  NODE_ENV: import.meta.env.MODE,
  IS_DEVELOPMENT: isDevelopment,
  IS_PRODUCTION: isProduction,
  
  // Configurações de debug
  DEBUG: import.meta.env.VITE_DEBUG === 'true' || isDevelopment,
  LOG_LEVEL: import.meta.env.VITE_LOG_LEVEL || (isDevelopment ? 'debug' : 'error'),
  
  // Configurações de cache
  CACHE_ENABLED: import.meta.env.VITE_CACHE_ENABLED === 'true' || isProduction,
  
  // Configurações de desenvolvimento
  HMR_PORT: import.meta.env.VITE_HMR_PORT || 5175,
  DEV_PORT: import.meta.env.VITE_DEV_PORT || 5173,
  
  // URLs específicas para facilitar troca
  LOCALHOST_API: API_URLS.local,
  SERVER_API: API_URLS.server,
};

// Função para trocar entre localhost e servidor
export const switchToLocalhost = () => {
  console.log('🔄 Trocando para localhost:', config.LOCALHOST_API);
  return config.LOCALHOST_API;
};

export const switchToServer = () => {
  console.log('🔄 Trocando para servidor:', config.SERVER_API);
  return config.SERVER_API;
};

// Log da configuração atual (apenas em desenvolvimento)
if (config.IS_DEVELOPMENT) {
  console.log('🔧 Configuração de ambiente:', {
    MODE: import.meta.env.MODE,
    API_URL: config.API_URL,
    DEBUG: config.DEBUG,
    CACHE_ENABLED: config.CACHE_ENABLED
  });
}

export default config;
