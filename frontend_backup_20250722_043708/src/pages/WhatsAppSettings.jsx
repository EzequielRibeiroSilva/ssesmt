import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  MessageCircle,
  Settings,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Eye,
  EyeOff,
  TestTube,
  Shield,
  Smartphone,
  Zap,
  XCircle,
  QrCode
} from "lucide-react";
import { useToast } from '@/hooks/use-toast';
import api from '@/services/api';
import { useAuth } from "../context/AuthContext";
import { Navigate } from "react-router-dom";

const WhatsAppSettings = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  // Verificar se o usuário é admin ou master
  if (!user || !['admin', 'master'].includes(user.type)) {
    return <Navigate to="/dashboard" replace />;
  }

  const [config, setConfig] = useState({
    isConfigured: false,
    baseURL: 'http://localhost:8080',
    instanceName: 'ssesmt-prod',
    apiKey: '',
    isDevelopment: false
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [status, setStatus] = useState('disconnected');
  const [qrCode, setQrCode] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadConfig();
    checkStatus();
  }, []);

  useEffect(() => {
    if (config.isConfigured) {
      checkStatus();
    }
  }, [config.isConfigured]);

  const loadConfig = async () => {
    try {
      setLoading(true);
      const response = await api.get('/whatsapp/config');
      
      if (response.data.success) {
        setConfig(response.data.data);
      }
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar configurações do WhatsApp",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      // Validações básicas
      if (!config.baseURL || !config.instanceName || !config.apiKey) {
        toast({
          title: "Erro",
          description: "Todos os campos são obrigatórios",
          variant: "destructive"
        });
        return;
      }

      const response = await api.post('/whatsapp/config', config);

      if (response.data.success) {
        toast({
          title: "Sucesso",
          description: "Configurações do WhatsApp salvas com sucesso",
        });
        await loadConfig();
      }
    } catch (error) {
      console.error('Erro ao salvar:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao salvar configurações",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const checkStatus = async () => {
    try {
      const response = await api.get('/whatsapp/status');
      if (response.data.success) {
        setStatus(response.data.data.status);
        if (response.data.data.qrCode) {
          setQrCode(response.data.data.qrCode);
        }
      }
    } catch (error) {
      console.error('Erro ao verificar status:', error);
      setStatus('error');
    }
  };

  const connectWhatsApp = async () => {
    try {
      setConnecting(true);
      setError('');
      setQrCode('');
      setStatus('connecting');

      const response = await api.post('/whatsapp/connect', {
        instanceName: config.instanceName || 'ssesmt-prod'
      });

      if (response.data.success) {
        setStatus('connecting');

        // Mostrar instruções para o usuário
        toast({
          title: "✅ Instância criada!",
          description: "Aguarde alguns segundos para o QR Code aparecer ou acesse https://app.ssesmt.com.br:8080 diretamente.",
          duration: 8000
        });

        // Verificar status periodicamente - MANTÉM QR CODE ATÉ CONECTAR
        let attempts = 0;
        const maxAttempts = 60; // 3 minutos para conectar

        const statusInterval = setInterval(async () => {
          attempts++;

          try {
            const statusResponse = await api.get('/whatsapp/status');
            const statusData = statusResponse.data.data;

            console.log('🔍 Status verificado:', statusData);

            if (statusData.status === 'connected') {
              setStatus('connected');
              setQrCode(''); // Só remove QR Code quando realmente conectado
              clearInterval(statusInterval);
              toast({
                title: "🎉 WhatsApp Conectado!",
                description: "WhatsApp conectado com sucesso!",
                duration: 5000
              });
            } else if (statusData.qrCode) {
              // SEMPRE atualiza o QR Code se disponível
              setQrCode(statusData.qrCode);
              setStatus('connecting');
              console.log('📱 QR Code atualizado');
            } else if (attempts >= maxAttempts) {
              clearInterval(statusInterval);
              setError('Tempo limite excedido. Tente novamente ou acesse https://app.ssesmt.com.br:8080 diretamente.');
              setStatus('error');
            }
          } catch (err) {
            console.error('Erro ao verificar status:', err);
            // NÃO remove o QR Code em caso de erro de verificação
          }
        }, 2000); // Verifica a cada 2 segundos

      } else {
        setError(response.data.message || 'Erro ao conectar WhatsApp');
        setStatus('error');
      }
    } catch (error) {
      console.error('Erro ao conectar WhatsApp:', error);
      setError(error.response?.data?.message || 'Erro de conexão com o servidor');
      setStatus('error');
    } finally {
      setConnecting(false);
    }
  };

  const disconnectWhatsApp = async () => {
    try {
      setConnecting(true);

      const response = await api.post('/whatsapp/disconnect', {
        instanceName: config.instanceName || 'ssesmt-prod'
      });

      if (response.data.success) {
        setStatus('disconnected');
        setQrCode('');
        toast({
          title: "WhatsApp Desconectado",
          description: "WhatsApp desconectado com sucesso!",
        });
      }
    } catch (error) {
      console.error('Erro ao desconectar WhatsApp:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao desconectar WhatsApp",
        variant: "destructive"
      });
    } finally {
      setConnecting(false);
    }
  };

  const handleTest = async () => {
    try {
      setTesting(true);

      if (!testPhone) {
        toast({
          title: "Erro",
          description: "Digite um número de WhatsApp para teste",
          variant: "destructive"
        });
        return;
      }

      const response = await api.post('/whatsapp/test', {
        phone: testPhone
      });

      if (response.data.success) {
        toast({
          title: "Sucesso",
          description: "Mensagem de teste enviada com sucesso!",
        });
      }
    } catch (error) {
      console.error('Erro no teste:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro no teste do WhatsApp",
        variant: "destructive"
      });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-6">
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-green-100">
                <MessageCircle className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Configurações do WhatsApp
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  Evolution API - Confirmações via WhatsApp
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Configure a integração com WhatsApp para envio de confirmações
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <Badge variant={config.isConfigured ? "default" : "secondary"}>
              {config.isConfigured ? (
                <>
                  <CheckCircle className="mr-1 h-3 w-3" />
                  Configurado
                </>
              ) : (
                <>
                  <AlertTriangle className="mr-1 h-3 w-3" />
                  Não Configurado
                </>
              )}
            </Badge>
            
            {config.isDevelopment && (
              <Badge variant="outline">
                <Zap className="mr-1 h-3 w-3" />
                Desenvolvimento
              </Badge>
            )}
          </div>
        </div>

        {/* Status Alert */}
        {!config.isConfigured && (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              WhatsApp não configurado. Configure a Evolution API para enviar confirmações via WhatsApp.
            </AlertDescription>
          </Alert>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configurações da Evolution API */}
        <Card>
          <CardHeader>
            <CardTitle>Configurações da Evolution API</CardTitle>
            <CardDescription>
              Configure a conexão com a Evolution API para WhatsApp
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="baseURL">URL da Evolution API</Label>
              <Input
                id="baseURL"
                value={config.baseURL}
                onChange={(e) => setConfig(prev => ({ ...prev, baseURL: e.target.value }))}
                placeholder="http://localhost:8080"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="instanceName">Nome da Instância</Label>
              <Input
                id="instanceName"
                value={config.instanceName}
                onChange={(e) => setConfig(prev => ({ ...prev, instanceName: e.target.value }))}
                placeholder="ssesmt-dev"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="apiKey">API Key</Label>
              <div className="relative">
                <Input
                  id="apiKey"
                  type={showApiKey ? "text" : "password"}
                  value={config.apiKey}
                  onChange={(e) => setConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                  placeholder="Sua API Key da Evolution API"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowApiKey(!showApiKey)}
                >
                  {showApiKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            <Button 
              onClick={handleSave} 
              disabled={saving}
              className="w-full"
            >
              {saving ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Salvando...
                </>
              ) : (
                <>
                  <Settings className="mr-2 h-4 w-4" />
                  Salvar Configurações
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Teste de WhatsApp */}
        <Card>
          <CardHeader>
            <CardTitle>Teste de Configuração</CardTitle>
            <CardDescription>
              Teste se as configurações estão funcionando corretamente
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="testPhone">Número para Teste</Label>
              <Input
                id="testPhone"
                type="tel"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="+5511999999999"
              />
              <p className="text-xs text-muted-foreground">
                Digite o número com código do país (ex: +5511999999999)
              </p>
            </div>

            <Button 
              onClick={handleTest} 
              disabled={testing || !testPhone || !config.isConfigured}
              variant="outline"
              className="w-full"
            >
              {testing ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Enviando teste...
                </>
              ) : (
                <>
                  <TestTube className="mr-2 h-4 w-4" />
                  Enviar Mensagem de Teste
                </>
              )}
            </Button>

            {config.isDevelopment && (
              <Alert>
                <Smartphone className="h-4 w-4" />
                <AlertDescription>
                  <strong>Modo Desenvolvimento:</strong> As mensagens serão simuladas nos logs do sistema.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Seção de Conexão WhatsApp */}
      {config.isConfigured && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Status da Conexão */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                Status da Conexão
              </CardTitle>
              <CardDescription>
                Conecte ou desconecte sua instância WhatsApp
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${
                    status === 'connected' ? 'bg-green-500' :
                    status === 'connecting' ? 'bg-yellow-500' :
                    'bg-red-500'
                  }`} />
                  <span className="font-medium">
                    {status === 'connected' ? 'Conectado' :
                     status === 'connecting' ? 'Conectando...' :
                     'Desconectado'}
                  </span>
                </div>
                <Badge variant={status === 'connected' ? 'default' : 'secondary'}>
                  {status === 'connected' ? 'Online' : 'Offline'}
                </Badge>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="flex gap-2">
                {status !== 'connected' ? (
                  <Button
                    onClick={connectWhatsApp}
                    disabled={connecting}
                    className="flex-1"
                  >
                    {connecting ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        Conectando...
                      </>
                    ) : (
                      <>
                        <MessageCircle className="mr-2 h-4 w-4" />
                        Conectar WhatsApp
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    onClick={disconnectWhatsApp}
                    disabled={connecting}
                    variant="outline"
                    className="flex-1"
                  >
                    {connecting ? (
                      <>
                        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                        Desconectando...
                      </>
                    ) : (
                      <>
                        <XCircle className="mr-2 h-4 w-4" />
                        Desconectar
                      </>
                    )}
                  </Button>
                )}

                <Button
                  onClick={checkStatus}
                  variant="outline"
                  size="icon"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>

              {status === 'connecting' && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Aguardando conexão:</strong> Escaneie o QR Code ao lado ou acesse{' '}
                    <a
                      href="https://app.ssesmt.com.br:8080"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      https://app.ssesmt.com.br:8080
                    </a>
                    {' '}diretamente.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* QR Code */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <QrCode className="h-5 w-5" />
                QR Code WhatsApp
              </CardTitle>
              <CardDescription>
                Escaneie com seu WhatsApp para conectar
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {qrCode ? (
                <div className="flex flex-col items-center space-y-4">
                  <div className="p-6 bg-white rounded-lg border-4 border-green-500 shadow-lg">
                    <img
                      src={qrCode}
                      alt="QR Code WhatsApp"
                      className="w-64 h-64 object-contain"
                      style={{ minWidth: '200px', minHeight: '200px', maxWidth: '300px', maxHeight: '300px' }}
                    />
                  </div>
                  <div className="text-center space-y-2">
                    <p className="text-sm font-medium">📱 Como conectar:</p>
                    <ol className="text-xs text-muted-foreground space-y-1">
                      <li>1. Abra o WhatsApp no seu celular</li>
                      <li>2. Toque em "Dispositivos conectados"</li>
                      <li>3. Toque em "Conectar um dispositivo"</li>
                      <li>4. Escaneie este QR Code</li>
                    </ol>
                  </div>
                </div>
              ) : status === 'connecting' ? (
                <div className="flex flex-col items-center space-y-4 py-8">
                  <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Gerando QR Code...</p>
                  <p className="text-xs text-center text-muted-foreground">
                    Se o QR Code não aparecer, acesse{' '}
                    <a
                      href="https://app.ssesmt.com.br:8080"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      https://app.ssesmt.com.br:8080
                    </a>
                  </p>
                </div>
              ) : status === 'connected' ? (
                <div className="flex flex-col items-center space-y-4 py-8">
                  <CheckCircle className="h-12 w-12 text-green-500" />
                  <p className="text-sm font-medium text-green-600">WhatsApp Conectado!</p>
                  <p className="text-xs text-center text-muted-foreground">
                    Seu WhatsApp está conectado e pronto para enviar mensagens.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center space-y-4 py-8">
                  <MessageCircle className="h-12 w-12 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Clique em "Conectar WhatsApp" para gerar o QR Code</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Informações Adicionais */}
      <Card>
        <CardHeader>
          <CardTitle>Informações da Evolution API</CardTitle>
          <CardDescription>
            Como configurar e usar a Evolution API
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium">📱 Configuração Inicial</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Instale a Evolution API via Docker</li>
                <li>• Crie uma instância WhatsApp</li>
                <li>• Conecte seu número comercial</li>
                <li>• Configure a API Key</li>
              </ul>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium">🔧 Recursos</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Envio de mensagens automáticas</li>
                <li>• Confirmações de EPI e treinamentos</li>
                <li>• Links de confirmação digital</li>
                <li>• Logs de entrega</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default WhatsAppSettings;
