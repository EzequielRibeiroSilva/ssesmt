import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Mail, 
  Settings, 
  CheckCircle, 
  AlertTriangle, 
  RefreshCw,
  Eye,
  EyeOff,
  TestTube,
  Shield
} from "lucide-react";
import { useToast } from '@/hooks/use-toast';
import api from '@/services/api';

const EmailSettings = () => {
  const [config, setConfig] = useState({
    service: 'gmail',
    host: 'smtp.gmail.com',
    port: 587,
    secure: false,
    user: '',
    password: '',
    isConfigured: false
  });
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testResult, setTestResult] = useState(null);

  const { toast } = useToast();

  // Carregar configurações atuais
  const loadEmailConfig = async () => {
    try {
      setLoading(true);
      const response = await api.get('/email/config');
      if (response.data.success) {
        setConfig(response.data.data);
      }
    } catch (error) {
      console.error('Erro ao carregar configurações:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar configurações de email",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Salvar configurações
  const handleSave = async () => {
    try {
      setSaving(true);
      
      const response = await api.post('/email/config', {
        service: config.service,
        host: config.host,
        port: parseInt(config.port),
        secure: config.secure,
        user: config.user,
        password: config.password
      });

      if (response.data.success) {
        toast({
          title: "Sucesso!",
          description: "Configurações de email salvas com sucesso",
        });
        setConfig(prev => ({ ...prev, isConfigured: true }));
      }
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao salvar configurações",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Testar configurações
  const handleTest = async () => {
    if (!testEmail) {
      toast({
        title: "Email necessário",
        description: "Digite um email para teste",
        variant: "destructive",
      });
      return;
    }

    try {
      setTesting(true);
      setTestResult(null);
      
      const response = await api.post('/email/test', {
        email: testEmail
      });

      if (response.data.success) {
        setTestResult({
          success: true,
          message: 'Email de teste enviado com sucesso!'
        });
        toast({
          title: "Teste realizado!",
          description: "Email de teste enviado com sucesso",
        });
      }
    } catch (error) {
      console.error('Erro no teste:', error);
      setTestResult({
        success: false,
        message: error.response?.data?.message || 'Erro no teste de email'
      });
      toast({
        title: "Erro no teste",
        description: "Falha ao enviar email de teste",
        variant: "destructive",
      });
    } finally {
      setTesting(false);
    }
  };

  // Carregar configurações ao montar
  useEffect(() => {
    loadEmailConfig();
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-96" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-lg">
          <Mail className="w-6 h-6 text-blue-600" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Configurações de Email</h1>
          <p className="text-muted-foreground">
            Configure o servidor SMTP para envio de confirmações digitais
          </p>
        </div>
      </div>

      {/* Status atual */}
      <Alert className="mb-6">
        {config.isConfigured ? (
          <>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Email configurado:</strong> Sistema pronto para enviar confirmações digitais
              {config.user && ` usando ${config.user.replace(/(.{2}).*(@.*)/, '$1***$2')}`}
            </AlertDescription>
          </>
        ) : (
          <>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <strong>Email não configurado:</strong> Configure o SMTP para habilitar confirmações digitais
            </AlertDescription>
          </>
        )}
      </Alert>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configurações SMTP */}
        <Card>
          <CardHeader>
            <CardTitle>Configurações SMTP</CardTitle>
            <CardDescription>
              Configure o servidor de email para envio de confirmações
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="service">Serviço de Email</Label>
              <select
                id="service"
                value={config.service}
                onChange={(e) => {
                  const service = e.target.value;
                  setConfig(prev => ({
                    ...prev,
                    service,
                    host: service === 'gmail' ? 'smtp.gmail.com' : 'email-smtp.us-east-1.amazonaws.com',
                    port: 587,
                    secure: false
                  }));
                }}
                className="w-full px-3 py-2 border border-input bg-background rounded-md text-sm"
              >
                <option value="gmail">Gmail</option>
                <option value="ses">Amazon SES</option>
                <option value="custom">Personalizado</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="host">Servidor SMTP</Label>
                <Input
                  id="host"
                  value={config.host}
                  onChange={(e) => setConfig(prev => ({ ...prev, host: e.target.value }))}
                  placeholder="smtp.gmail.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="port">Porta</Label>
                <Input
                  id="port"
                  type="number"
                  value={config.port}
                  onChange={(e) => setConfig(prev => ({ ...prev, port: e.target.value }))}
                  placeholder="587"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="user">Email/Usuário</Label>
              <Input
                id="user"
                type="email"
                value={config.user}
                onChange={(e) => setConfig(prev => ({ ...prev, user: e.target.value }))}
                placeholder="seu-email@gmail.com"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Senha/Token</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={config.password}
                  onChange={(e) => setConfig(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="Senha de app ou token"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="secure"
                checked={config.secure}
                onChange={(e) => setConfig(prev => ({ ...prev, secure: e.target.checked }))}
                className="h-4 w-4"
              />
              <Label htmlFor="secure" className="text-sm">
                Usar SSL/TLS (porta 465)
              </Label>
            </div>

            <Button 
              onClick={handleSave} 
              disabled={saving || !config.user || !config.password}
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

        {/* Teste de Email */}
        <Card>
          <CardHeader>
            <CardTitle>Teste de Configuração</CardTitle>
            <CardDescription>
              Teste se as configurações estão funcionando corretamente
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="testEmail">Email para Teste</Label>
              <Input
                id="testEmail"
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="teste@exemplo.com"
              />
            </div>

            <Button 
              onClick={handleTest} 
              disabled={testing || !testEmail || !config.isConfigured}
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
                  Enviar Email de Teste
                </>
              )}
            </Button>

            {testResult && (
              <Alert variant={testResult.success ? "default" : "destructive"}>
                {testResult.success ? (
                  <CheckCircle className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                <AlertDescription>
                  {testResult.message}
                </AlertDescription>
              </Alert>
            )}

            {/* Instruções */}
            <div className="mt-6 p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">📧 Instruções para Gmail:</h4>
              <ol className="text-sm space-y-1 text-muted-foreground">
                <li>1. Ative a verificação em duas etapas</li>
                <li>2. Vá em "Senhas de app" no Google</li>
                <li>3. Gere uma senha específica para este app</li>
                <li>4. Use essa senha no campo "Senha/Token"</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EmailSettings;
