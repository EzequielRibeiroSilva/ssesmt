import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Bell,
  Clock,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Play,
  BarChart3,
  Activity,
  Mail,
  Settings,
  TrendingUp,
  Calendar,
  Users,
  Zap,
  Shield,
  Lock
} from "lucide-react";
import { useToast } from '@/hooks/use-toast';
import { useUnit } from '@/context/UnitContext';
import { useAuth } from '@/context/AuthContext';
import { Navigate } from 'react-router-dom';
import api from '@/services/api';

const NotificationDashboard = () => {
  const [stats, setStats] = useState(null);
  const [jobStatus, setJobStatus] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [runningJob, setRunningJob] = useState(false);
  const [processingType, setProcessingType] = useState(null);

  const { toast } = useToast();
  const { selectedUnit } = useUnit();
  const { user } = useAuth();

  // 🔒 CONTROLE DE ACESSO ADMINISTRATIVO
  // Verificar se usuário tem permissão para acessar esta página
  const isAdmin = user?.type === 'admin' || user?.type === 'master';

  // Redirecionar usuários não-admin para dashboard principal
  if (!isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  // Carregar dados do dashboard
  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      const params = {};
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      // Carregar dados com tratamento individual de erros
      const promises = [
        api.get('/notifications/stats', { params }).catch(err => {
          console.error('❌ Erro ao carregar stats:', err);
          return { data: { data: null } };
        }),
        api.get('/notifications/job/status').catch(err => {
          console.error('❌ Erro ao carregar job status:', err);
          return { data: { data: null } };
        }),
        api.get('/notifications/metrics').catch(err => {
          console.error('❌ Erro ao carregar metrics:', err);
          return { data: { data: null } };
        })
      ];

      const [statsResponse, jobResponse, metricsResponse] = await Promise.all(promises);

      // Definir dados apenas se não houver erro
      if (statsResponse.data.data) {
        setStats(statsResponse.data.data);
      }
      if (jobResponse.data.data) {
        setJobStatus(jobResponse.data.data);
      }
      if (metricsResponse.data.data) {
        setMetrics(metricsResponse.data.data);
      }
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
      toast({
        title: "Erro",
        description: "Falha ao carregar dados do dashboard. Verifique sua conexão e permissões.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Executar job manualmente
  const handleRunJob = async () => {
    try {
      setRunningJob(true);
      
      const response = await api.post('/notifications/job/run');
      
      if (response.data.success) {
        toast({
          title: "Job executado!",
          description: "Job de notificações executado com sucesso",
        });
        
        // Recarregar dados após 2 segundos
        setTimeout(() => {
          loadDashboardData();
        }, 2000);
      }
    } catch (error) {
      console.error('Erro ao executar job:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao executar job",
        variant: "destructive",
      });
    } finally {
      setRunningJob(false);
    }
  };

  // Processar notificações específicas
  const handleProcessNotifications = async (type) => {
    try {
      setProcessingType(type);
      
      const response = await api.post('/notifications/process', { type });
      
      if (response.data.success) {
        toast({
          title: "Processamento concluído!",
          description: response.data.message,
        });
        
        // Recarregar dados
        loadDashboardData();
      }
    } catch (error) {
      console.error('Erro ao processar notificações:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao processar notificações",
        variant: "destructive",
      });
    } finally {
      setProcessingType(null);
    }
  };

  // Carregar dados ao montar componente
  useEffect(() => {
    loadDashboardData();
    
    // Auto-refresh a cada 30 segundos
    const interval = setInterval(loadDashboardData, 30000);
    return () => clearInterval(interval);
  }, [selectedUnit]);

  // Função para formatar data
  const formatDate = (dateString) => {
    if (!dateString) return 'Nunca';
    return new Date(dateString).toLocaleString('pt-BR');
  };

  // Função para obter cor do status
  const getStatusColor = (isRunning, isScheduled) => {
    if (isRunning) return 'bg-blue-500';
    if (isScheduled) return 'bg-green-500';
    return 'bg-red-500';
  };

  // Função para obter texto do status
  const getStatusText = (isRunning, isScheduled) => {
    if (isRunning) return 'Executando';
    if (isScheduled) return 'Ativo';
    return 'Parado';
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-4 w-24" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header - Design Minimalista */}
      <div className="space-y-6">
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Dashboard de Notificações
                </h1>
                <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Lock className="h-3 w-3" />
                  Área Administrativa - Sistema de monitoramento ativo
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Monitoramento e controle do sistema de notificações automáticas • Acesso restrito a administradores
            </p>
          </div>

          <div className="flex flex-col space-y-2 lg:flex-row lg:space-y-0 lg:space-x-3">
            <Button onClick={loadDashboardData} variant="outline" size="sm" className="w-full lg:w-auto font-medium">
              <RefreshCw className="mr-2 h-4 w-4" />
              Atualizar
            </Button>
            <Button
              onClick={handleRunJob}
              disabled={runningJob || jobStatus?.isRunning}
              size="sm"
              className="w-full lg:w-auto font-medium"
            >
              {runningJob || jobStatus?.isRunning ? (
                <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Play className="mr-2 h-4 w-4" />
              )}
              Executar Job
            </Button>
          </div>
        </div>

        {/* Status do Job - Design Minimalista */}
        {jobStatus && (
          <Alert className="border-0 bg-primary/5">
            <Activity className="h-4 w-4 text-primary" />
            <AlertDescription className="text-muted-foreground">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${getStatusColor(jobStatus.isRunning, jobStatus.isScheduled)}`}></div>
                  <span className="font-medium">Status do Job:</span> {getStatusText(jobStatus.isRunning, jobStatus.isScheduled)}
                  {jobStatus.lastRun && (
                    <span className="text-sm text-muted-foreground">
                      • Última execução: {formatDate(jobStatus.lastRun)}
                    </span>
                  )}
                </div>
                {jobStatus.nextRun && (
                  <Badge variant="outline" className="font-medium">
                    Próxima: {formatDate(jobStatus.nextRun)}
                  </Badge>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}
      </div>

      {/* Debug: Mostrar estado dos dados */}
      {process.env.NODE_ENV === 'development' && (
        <Alert className="border-blue-200 bg-blue-50">
          <Activity className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            <strong>Debug:</strong> Loading: {loading.toString()} | Stats: {stats ? 'Carregado' : 'Null'} |
            {stats && ` Total: ${stats.total}, Pendentes: ${stats.pending}, Confirmadas: ${stats.confirmed}, Expiradas: ${stats.expired}`}
          </AlertDescription>
        </Alert>
      )}

      {/* Estatísticas Principais - Design Minimalista */}
      {stats ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <BarChart3 className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total</p>
                  <p className="text-3xl font-bold tracking-tight text-foreground">{stats.total || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-muted/50">
                  <Clock className="h-6 w-6 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Pendentes</p>
                  <p className="text-3xl font-bold tracking-tight text-muted-foreground">{stats.pending || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <CheckCircle className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Confirmadas</p>
                  <p className="text-3xl font-bold tracking-tight text-primary">{stats.confirmed || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-destructive/10">
                  <AlertTriangle className="h-6 w-6 text-destructive" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Expiradas</p>
                  <p className="text-3xl font-bold tracking-tight text-destructive">{stats.expired || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        /* Fallback quando stats não carregam */
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-muted/50">
                  <BarChart3 className="h-6 w-6 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total</p>
                  <p className="text-3xl font-bold tracking-tight text-muted-foreground">--</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-muted/50">
                  <Clock className="h-6 w-6 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Pendentes</p>
                  <p className="text-3xl font-bold tracking-tight text-muted-foreground">--</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-muted/50">
                  <CheckCircle className="h-6 w-6 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Confirmadas</p>
                  <p className="text-3xl font-bold tracking-tight text-muted-foreground">--</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 rounded-xl bg-muted/50">
                  <AlertTriangle className="h-6 w-6 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Expiradas</p>
                  <p className="text-3xl font-bold tracking-tight text-muted-foreground">--</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Controles de Processamento - Design Minimalista */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold">Processamento Manual</CardTitle>
            <CardDescription className="text-muted-foreground">
              Execute processamentos específicos de notificações
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-0">
            <div className="grid grid-cols-1 gap-3">
              <Button
                onClick={() => handleProcessNotifications('reminders')}
                disabled={processingType === 'reminders'}
                variant="outline"
                className="justify-start font-medium"
              >
                {processingType === 'reminders' ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="mr-2 h-4 w-4" />
                )}
                Processar Lembretes
              </Button>

              <Button
                onClick={() => handleProcessNotifications('expired')}
                disabled={processingType === 'expired'}
                variant="outline"
                className="justify-start font-medium"
              >
                {processingType === 'expired' ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Clock className="mr-2 h-4 w-4" />
                )}
                Processar Expiradas
              </Button>

              <Button
                onClick={() => handleProcessNotifications('system_alerts')}
                disabled={processingType === 'system_alerts'}
                variant="outline"
                className="justify-start font-medium"
              >
                {processingType === 'system_alerts' ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <AlertTriangle className="mr-2 h-4 w-4" />
                )}
                Processar Alertas do Sistema
              </Button>

              <Button
                onClick={() => handleProcessNotifications('all')}
                disabled={processingType === 'all'}
                className="justify-start font-medium"
              >
                {processingType === 'all' ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="mr-2 h-4 w-4" />
                )}
                Processar Todas
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Estatísticas do Job - Design Minimalista */}
        {jobStatus?.stats && (
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold">Estatísticas do Job</CardTitle>
              <CardDescription className="text-muted-foreground">
                Performance e histórico de execuções
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 pt-0">
              <div className="grid grid-cols-2 gap-6">
                <div className="text-center p-4 bg-primary/5 rounded-xl">
                  <div className="text-3xl font-bold tracking-tight text-primary">
                    {jobStatus.stats.successfulRuns}
                  </div>
                  <p className="text-sm font-medium text-muted-foreground mt-1">Sucessos</p>
                </div>
                <div className="text-center p-4 bg-destructive/5 rounded-xl">
                  <div className="text-3xl font-bold tracking-tight text-destructive">
                    {jobStatus.stats.failedRuns}
                  </div>
                  <p className="text-sm font-medium text-muted-foreground mt-1">Falhas</p>
                </div>
              </div>

              <div className="text-center p-4 bg-muted/20 rounded-xl">
                <div className="text-2xl font-bold tracking-tight text-foreground">
                  {jobStatus.stats.totalRuns}
                </div>
                <p className="text-sm font-medium text-muted-foreground mt-1">Total de Execuções</p>
              </div>

              {jobStatus.stats.lastError && (
                <Alert variant="destructive" className="border-0">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <span className="font-medium">Último erro:</span> {jobStatus.stats.lastError}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Métricas de Performance - Design Minimalista */}
      {metrics && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold">Métricas de Performance</CardTitle>
            <CardDescription className="text-muted-foreground">
              Análise de confirmações e tempo de resposta
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-primary/5 rounded-xl">
                <div className="text-2xl font-bold tracking-tight text-primary">
                  {Math.round(metrics.averageConfirmationTime / 3600) || 0}h
                </div>
                <p className="text-sm font-medium text-muted-foreground mt-1">Tempo Médio de Confirmação</p>
              </div>

              <div className="text-center p-4 bg-primary/5 rounded-xl">
                <div className="text-2xl font-bold tracking-tight text-foreground">
                  {metrics.confirmationRates?.last7Days?.length || 0}
                </div>
                <p className="text-sm font-medium text-muted-foreground mt-1">Tipos Ativos (7 dias)</p>
              </div>

              <div className="text-center p-4 bg-primary/5 rounded-xl">
                <div className="text-2xl font-bold tracking-tight text-foreground">
                  {metrics.confirmationRates?.last30Days?.length || 0}
                </div>
                <p className="text-sm font-medium text-muted-foreground mt-1">Tipos Ativos (30 dias)</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default NotificationDashboard;
