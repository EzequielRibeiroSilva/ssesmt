/**
 * Componente de debug para mostrar informações do ambiente
 * Apenas visível para usuários administradores (Super Admins)
 */

import React, { useState } from 'react';
import { useEnvironment } from '../hooks/useEnvironment';
import { useAuth } from '../context/AuthContext';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import {
  Monitor,
  Server,
  Wifi,
  WifiOff,
  Settings,
  Eye,
  EyeOff,
  RefreshCw,
  CheckCircle,
  XCircle
} from 'lucide-react';

const EnvironmentDebug = () => {
  const {
    config,
    environmentInfo,
    switchToLocal,
    switchToRemote,
    checkApiHealth,
    isOnline
  } = useEnvironment();

  const { user, isSuperAdmin } = useAuth();

  const [isVisible, setIsVisible] = useState(false);
  const [apiHealthStatus, setApiHealthStatus] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  // Só mostrar para usuários Super Admin
  if (!user || !isSuperAdmin) {
    return null;
  }

  const handleHealthCheck = async () => {
    setCheckingHealth(true);
    try {
      const isHealthy = await checkApiHealth();
      setApiHealthStatus(isHealthy);
    } catch (error) {
      setApiHealthStatus(false);
    } finally {
      setCheckingHealth(false);
    }
  };

  const getEnvironmentBadgeColor = () => {
    if (environmentInfo.isLocalhost) return 'bg-blue-500';
    if (environmentInfo.isRemoteServer) return 'bg-green-500';
    return 'bg-gray-500';
  };

  const getEnvironmentLabel = () => {
    if (environmentInfo.isLocalhost) return 'Localhost';
    if (environmentInfo.isRemoteServer) return 'Servidor';
    return 'Desconhecido';
  };

  if (!isVisible) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          onClick={() => setIsVisible(true)}
          size="sm"
          variant="outline"
          className="bg-black/80 text-white border-gray-600 hover:bg-black/90"
        >
          <Settings className="h-4 w-4 mr-1" />
          ADMIN
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80">
      <Card className="bg-black/90 text-white border-gray-600">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center">
              <Settings className="h-4 w-4 mr-2" />
              Admin - Ambiente
            </CardTitle>
            <Button
              onClick={() => setIsVisible(false)}
              size="sm"
              variant="ghost"
              className="h-6 w-6 p-0 text-gray-400 hover:text-white"
            >
              <EyeOff className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-3 text-xs">
          {/* Status da Conexão */}
          <div className="flex items-center justify-between">
            <span className="text-gray-300">Conexão:</span>
            <div className="flex items-center">
              {isOnline ? (
                <>
                  <Wifi className="h-3 w-3 mr-1 text-green-400" />
                  <span className="text-green-400">Online</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3 mr-1 text-red-400" />
                  <span className="text-red-400">Offline</span>
                </>
              )}
            </div>
          </div>

          {/* Ambiente Atual */}
          <div className="flex items-center justify-between">
            <span className="text-gray-300">Ambiente:</span>
            <Badge className={`${getEnvironmentBadgeColor()} text-white text-xs`}>
              {getEnvironmentLabel()}
            </Badge>
          </div>

          {/* Modo */}
          <div className="flex items-center justify-between">
            <span className="text-gray-300">Modo:</span>
            <Badge variant={environmentInfo.isDevelopment ? 'default' : 'secondary'}>
              {environmentInfo.mode}
            </Badge>
          </div>

          {/* URL da API */}
          <div className="space-y-1">
            <span className="text-gray-300">API URL:</span>
            <div className="bg-gray-800 p-2 rounded text-xs font-mono break-all">
              {config.API_URL}
            </div>
          </div>

          {/* Health Check */}
          <div className="flex items-center justify-between">
            <span className="text-gray-300">API Status:</span>
            <div className="flex items-center space-x-2">
              {apiHealthStatus !== null && (
                <>
                  {apiHealthStatus ? (
                    <CheckCircle className="h-3 w-3 text-green-400" />
                  ) : (
                    <XCircle className="h-3 w-3 text-red-400" />
                  )}
                  <span className={apiHealthStatus ? 'text-green-400' : 'text-red-400'}>
                    {apiHealthStatus ? 'OK' : 'Erro'}
                  </span>
                </>
              )}
              <Button
                onClick={handleHealthCheck}
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0"
                disabled={checkingHealth}
              >
                <RefreshCw className={`h-3 w-3 ${checkingHealth ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>

          {/* Configurações */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-300">Debug:</span>
              <span className={config.DEBUG ? 'text-green-400' : 'text-red-400'}>
                {config.DEBUG ? 'ON' : 'OFF'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">Cache:</span>
              <span className={config.CACHE_ENABLED ? 'text-green-400' : 'text-red-400'}>
                {config.CACHE_ENABLED ? 'ON' : 'OFF'}
              </span>
            </div>
          </div>

          {/* Botões de Troca */}
          <div className="flex space-x-2 pt-2">
            <Button
              onClick={switchToLocal}
              size="sm"
              variant={environmentInfo.isLocalhost ? 'default' : 'outline'}
              className="flex-1 text-xs"
              disabled={environmentInfo.isLocalhost}
            >
              <Monitor className="h-3 w-3 mr-1" />
              Local
            </Button>
            <Button
              onClick={switchToRemote}
              size="sm"
              variant={environmentInfo.isRemoteServer ? 'default' : 'outline'}
              className="flex-1 text-xs"
              disabled={environmentInfo.isRemoteServer}
            >
              <Server className="h-3 w-3 mr-1" />
              Servidor
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EnvironmentDebug;
