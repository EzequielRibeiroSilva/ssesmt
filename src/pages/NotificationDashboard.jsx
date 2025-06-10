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
  Zap
} from "lucide-react";
import { useToast } from '@/hooks/use-toast';
import { useUnit } from '@/context/UnitContext';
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

  // Carregar dados do dashboard
  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      const params = {};
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      // Carregar estatísticas, status do job e métricas em paralelo
      const [statsResponse, jobResponse, metricsResponse] = await Promise.all([
        api.get('/notifications/stats', { params }),
        api.get('/notifications/job/status'),
        api.get('/notifications/metrics')
      ]);

      setStats(statsResponse.data.data);
      setJobStatus(jobResponse.data.data);
      setMetrics(metricsResponse.data.data);
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados do dashboard",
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
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard de Notificações</h1>
          <p className="text-muted-foreground">
            Monitoramento e controle do sistema de notificações automáticas
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={loadDashboardData} variant="outline" size="sm">
            <RefreshCw className="mr-2 h-4 w-4" />
            Atualizar
          </Button>
          <Button 
            onClick={handleRunJob} 
            disabled={runningJob || jobStatus?.isRunning}
            size="sm"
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

      {/* Status do Job */}
      {jobStatus && (
        <Alert className="mb-6">
          <Activity className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${getStatusColor(jobStatus.isRunning, jobStatus.isScheduled)}`}></div>
                <strong>Status do Job:</strong> {getStatusText(jobStatus.isRunning, jobStatus.isScheduled)}
                {jobStatus.lastRun && (
                  <span className="text-sm text-muted-foreground">
                    • Última execução: {formatDate(jobStatus.lastRun)}
                  </span>
                )}
              </div>
              {jobStatus.nextRun && (
                <Badge variant="outline">
                  Próxima: {formatDate(jobStatus.nextRun)}
                </Badge>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Estatísticas Principais */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total || 0}</div>
              <p className="text-xs text-muted-foreground">
                Confirmações registradas
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pendentes</CardTitle>
              <Clock className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.pending || 0}</div>
              <p className="text-xs text-muted-foreground">
                Aguardando confirmação
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Confirmadas</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.confirmed || 0}</div>
              <p className="text-xs text-muted-foreground">
                Confirmações concluídas
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Expiradas</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.expired || 0}</div>
              <p className="text-xs text-muted-foreground">
                Links expirados
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Controles de Processamento */}
        <Card>
          <CardHeader>
            <CardTitle>Processamento Manual</CardTitle>
            <CardDescription>
              Execute processamentos específicos de notificações
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3">
              <Button
                onClick={() => handleProcessNotifications('reminders')}
                disabled={processingType === 'reminders'}
                variant="outline"
                className="justify-start"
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
                className="justify-start"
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
                className="justify-start"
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
                className="justify-start"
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

        {/* Estatísticas do Job */}
        {jobStatus?.stats && (
          <Card>
            <CardHeader>
              <CardTitle>Estatísticas do Job</CardTitle>
              <CardDescription>
                Performance e histórico de execuções
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {jobStatus.stats.successfulRuns}
                    </div>
                    <p className="text-xs text-muted-foreground">Sucessos</p>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">
                      {jobStatus.stats.failedRuns}
                    </div>
                    <p className="text-xs text-muted-foreground">Falhas</p>
                  </div>
                </div>
                
                <div className="text-center">
                  <div className="text-lg font-semibold">
                    {jobStatus.stats.totalRuns}
                  </div>
                  <p className="text-xs text-muted-foreground">Total de Execuções</p>
                </div>
                
                {jobStatus.stats.lastError && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Último erro:</strong> {jobStatus.stats.lastError}
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Métricas de Performance */}
      {metrics && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Métricas de Performance</CardTitle>
            <CardDescription>
              Análise de confirmações e tempo de resposta
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-lg font-semibold">
                  {Math.round(metrics.averageConfirmationTime / 3600) || 0}h
                </div>
                <p className="text-xs text-muted-foreground">Tempo Médio de Confirmação</p>
              </div>
              
              <div className="text-center">
                <div className="text-lg font-semibold">
                  {metrics.confirmationRates?.last7Days?.length || 0}
                </div>
                <p className="text-xs text-muted-foreground">Tipos Ativos (7 dias)</p>
              </div>
              
              <div className="text-center">
                <div className="text-lg font-semibold">
                  {metrics.confirmationRates?.last30Days?.length || 0}
                </div>
                <p className="text-xs text-muted-foreground">Tipos Ativos (30 dias)</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default NotificationDashboard;
