/**
 * Hook personalizado para gerenciar configurações de ambiente
 * Facilita o acesso às configurações e permite troca dinâmica de ambiente
 */

import { useState, useEffect, useCallback } from 'react';
import { config, switchToLocalhost, switchToServer } from '../../env-config.js';

export const useEnvironment = () => {
  const [currentConfig, setCurrentConfig] = useState(config);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  // Monitorar status de conexão
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Função para trocar para localhost
  const switchToLocal = useCallback(() => {
    const newApiUrl = switchToLocalhost();
    setCurrentConfig(prev => ({
      ...prev,
      API_URL: newApiUrl
    }));
    
    if (currentConfig.DEBUG) {
      console.log('🔄 Ambiente alterado para localhost');
    }
  }, [currentConfig.DEBUG]);

  // Função para trocar para servidor
  const switchToRemote = useCallback(() => {
    const newApiUrl = switchToServer();
    setCurrentConfig(prev => ({
      ...prev,
      API_URL: newApiUrl
    }));
    
    if (currentConfig.DEBUG) {
      console.log('🔄 Ambiente alterado para servidor remoto');
    }
  }, [currentConfig.DEBUG]);

  // Função para detectar se está usando localhost
  const isLocalhost = useCallback(() => {
    return currentConfig.API_URL.includes('localhost') || 
           currentConfig.API_URL.includes('127.0.0.1');
  }, [currentConfig.API_URL]);

  // Função para detectar se está usando servidor remoto
  const isRemoteServer = useCallback(() => {
    return !isLocalhost() && (currentConfig.API_URL.includes('app.ssesmt.com.br') || currentConfig.API_URL.includes('147.93.146.61'));
  }, [isLocalhost, currentConfig.API_URL]);

  // Função para obter informações do ambiente atual
  const getEnvironmentInfo = useCallback(() => {
    return {
      mode: currentConfig.NODE_ENV,
      isDevelopment: currentConfig.IS_DEVELOPMENT,
      isProduction: currentConfig.IS_PRODUCTION,
      apiUrl: currentConfig.API_URL,
      isLocalhost: isLocalhost(),
      isRemoteServer: isRemoteServer(),
      debugEnabled: currentConfig.DEBUG,
      cacheEnabled: currentConfig.CACHE_ENABLED,
      isOnline
    };
  }, [currentConfig, isLocalhost, isRemoteServer, isOnline]);

  // Função para log de debug (apenas se debug estiver habilitado)
  const debugLog = useCallback((message, data = null) => {
    if (currentConfig.DEBUG) {
      if (data) {
        console.log(`🔧 [ENV] ${message}`, data);
      } else {
        console.log(`🔧 [ENV] ${message}`);
      }
    }
  }, [currentConfig.DEBUG]);

  // Função para verificar se a API está acessível
  const checkApiHealth = useCallback(async () => {
    try {
      const response = await fetch(`${currentConfig.API_URL}/health`, {
        method: 'GET',
        timeout: 5000
      });
      return response.ok;
    } catch (error) {
      debugLog('API health check failed', error);
      return false;
    }
  }, [currentConfig.API_URL, debugLog]);

  return {
    // Configurações atuais
    config: currentConfig,
    
    // Informações do ambiente
    environmentInfo: getEnvironmentInfo(),
    
    // Funções de controle
    switchToLocal,
    switchToRemote,
    
    // Funções de verificação
    isLocalhost,
    isRemoteServer,
    checkApiHealth,
    
    // Utilitários
    debugLog,
    
    // Status
    isOnline
  };
};

export default useEnvironment;
