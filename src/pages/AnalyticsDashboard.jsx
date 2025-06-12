import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Users, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  RefreshCw,
  Download,
  Calendar,
  Filter,
  Lightbulb,
  Activity
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';
import { useToast } from '@/hooks/use-toast';
import { useUnit } from '@/context/UnitContext';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';

const AnalyticsDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [insights, setInsights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState(30);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(null);

  const { toast } = useToast();
  const { selectedUnit } = useUnit();
  const { user } = useAuth();

  // Cores para gráficos
  const colors = {
    primary: '#3B82F6',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
    info: '#6366F1',
    muted: '#6B7280'
  };

  // Carregar dados de analytics
  const loadAnalytics = async (showRefreshIndicator = false) => {
    try {
      if (showRefreshIndicator) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const params = { period: selectedPeriod };
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      // Carregar analytics e insights em paralelo
      const [analyticsResponse, insightsResponse] = await Promise.all([
        api.get('/analytics/dashboard', { params }),
        api.get('/analytics/insights', { params })
      ]);

      setAnalytics(analyticsResponse.data.data);
      setInsights(insightsResponse.data.data.insights || []);
    } catch (error) {
      console.error('Erro ao carregar analytics:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados de analytics",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Função para exportar relatório
  const handleExport = async (format) => {
    try {
      console.log(`🔄 Iniciando exportação ${format}...`);
      console.log(`👤 Usuário logado:`, user);
      console.log(`🔑 Tipo do usuário:`, user?.type);

      // Verificar se o usuário está logado
      if (!user) {
        toast({
          title: "Erro de autenticação",
          description: "Usuário não está logado",
          variant: "destructive",
        });
        return;
      }

      setExporting(format);

      const params = { period: selectedPeriod };
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      console.log(`📊 Parâmetros da exportação:`, params);
      console.log(`🌐 URL da requisição: /analytics/export/${format}`);

      // Verificar se há token de autenticação
      const token = localStorage.getItem('token');
      if (!token) {
        toast({
          title: "Erro de autenticação",
          description: "Token de acesso não encontrado",
          variant: "destructive",
        });
        setExporting(null);
        return;
      }

      // Fazer download do arquivo
      const response = await api.get(`/analytics/export/${format}`, {
        params,
        responseType: 'blob',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log(`✅ Resposta recebida:`, response);
      console.log(`📁 Tipo de conteúdo:`, response.headers['content-type']);
      console.log(`📏 Tamanho do arquivo:`, response.data.size);

      // Verificar se a resposta é um blob válido
      if (!response.data || response.data.size === 0) {
        throw new Error('Arquivo vazio recebido do servidor');
      }

      // Criar URL para download
      const blob = new Blob([response.data], {
        type: response.headers['content-type'] || 'application/octet-stream'
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // Definir nome do arquivo
      const timestamp = new Date().toISOString().slice(0, 10);
      const filename = `relatorio_analytics_${timestamp}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
      link.setAttribute('download', filename);

      console.log(`💾 Iniciando download do arquivo: ${filename}`);

      // Fazer download
      document.body.appendChild(link);
      link.click();
      link.remove();

      // Limpar URL após um pequeno delay
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 100);

      toast({
        title: "Exportação concluída!",
        description: `Relatório ${format.toUpperCase()} baixado com sucesso`,
      });
    } catch (error) {
      console.error(`❌ Erro ao exportar ${format}:`, error);
      console.error(`❌ Detalhes do erro:`, error.response?.data);
      console.error(`❌ Status do erro:`, error.response?.status);
      console.error(`❌ Headers do erro:`, error.response?.headers);

      let errorMessage = 'Erro desconhecido';

      if (error.response?.status === 403) {
        errorMessage = 'Acesso negado. Você não tem permissão para exportar relatórios.';
      } else if (error.response?.status === 401) {
        errorMessage = 'Sessão expirada. Faça login novamente.';
      } else if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: "Erro na exportação",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setExporting(null);
    }
  };

  // Carregar dados ao montar componente
  useEffect(() => {
    loadAnalytics();
    // Debug: verificar usuário logado
    console.log('🔍 DEBUG - Usuário logado:', user);
    console.log('🔍 DEBUG - Tipo do usuário:', user?.type);
    console.log('🔍 DEBUG - Token no localStorage:', localStorage.getItem('token') ? 'Presente' : 'Ausente');
  }, [selectedUnit, selectedPeriod, user]);

  // Função para formatar números
  const formatNumber = (num) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  // Função para obter cor do insight
  const getInsightColor = (type) => {
    switch (type) {
      case 'success': return 'text-green-600 bg-green-50 border-green-200';
      case 'warning': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'error': return 'text-red-600 bg-red-50 border-red-200';
      case 'info': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  // Função para obter ícone do insight
  const getInsightIcon = (type) => {
    switch (type) {
      case 'success': return CheckCircle;
      case 'warning': return AlertTriangle;
      case 'error': return AlertTriangle;
      case 'info': return Lightbulb;
      default: return Activity;
    }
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-48" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-64 w-full" />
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
          <h1 className="text-3xl font-bold tracking-tight">Analytics Dashboard</h1>
          <p className="text-muted-foreground">
            Análise avançada de confirmações digitais e performance do sistema
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(parseInt(e.target.value))}
            className="px-3 py-2 border border-input bg-background rounded-md text-sm"
          >
            <option value={7}>Últimos 7 dias</option>
            <option value={30}>Últimos 30 dias</option>
            <option value={90}>Últimos 90 dias</option>
            <option value={365}>Último ano</option>
          </select>

          <Button
            onClick={() => {
              console.log('🔘 Botão Excel clicado!');
              handleExport('excel');
            }}
            variant="outline"
            size="sm"
            disabled={exporting === 'excel'}
          >
            {exporting === 'excel' ? (
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Excel
          </Button>

          <Button
            onClick={() => handleExport('pdf')}
            variant="outline"
            size="sm"
            disabled={exporting === 'pdf'}
          >
            {exporting === 'pdf' ? (
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            PDF
          </Button>

          <Button
            onClick={() => loadAnalytics(true)}
            variant="outline"
            size="sm"
            disabled={refreshing}
          >
            {refreshing ? (
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            Atualizar
          </Button>
        </div>
      </div>

      {analytics && (
        <>
          {/* Cards de Métricas Principais */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Confirmações</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatNumber(analytics.metrics.total)}</div>
                <p className="text-xs text-muted-foreground">
                  {analytics.metrics.periodTotal} nos últimos {selectedPeriod} dias
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Taxa de Confirmação</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.metrics.confirmationRate}%</div>
                <p className="text-xs text-muted-foreground">
                  {analytics.metrics.confirmed} confirmadas
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Tempo Médio</CardTitle>
                <Clock className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.metrics.averageConfirmationTime}h</div>
                <p className="text-xs text-muted-foreground">
                  Para confirmação
                </p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Saúde do Sistema</CardTitle>
                <Activity className="h-4 w-4 text-purple-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.performance.systemHealth.score}/100</div>
                <p className="text-xs text-muted-foreground">
                  Status: {analytics.performance.systemHealth.status}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Gráficos Principais */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Gráfico de Tendências */}
            <Card>
              <CardHeader>
                <CardTitle>Tendência de Confirmações</CardTitle>
                <CardDescription>
                  Evolução das confirmações ao longo do tempo
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={analytics.trends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="period" 
                      tickFormatter={(value) => new Date(value).toLocaleDateString('pt-BR', { 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    />
                    <YAxis />
                    <Tooltip 
                      labelFormatter={(value) => new Date(value).toLocaleDateString('pt-BR')}
                    />
                    <Legend />
                    <Area 
                      type="monotone" 
                      dataKey="confirmed" 
                      stackId="1"
                      stroke={colors.success} 
                      fill={colors.success}
                      name="Confirmadas"
                    />
                    <Area 
                      type="monotone" 
                      dataKey="pending" 
                      stackId="1"
                      stroke={colors.warning} 
                      fill={colors.warning}
                      name="Pendentes"
                    />
                    <Area 
                      type="monotone" 
                      dataKey="expired" 
                      stackId="1"
                      stroke={colors.danger} 
                      fill={colors.danger}
                      name="Expiradas"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Gráfico por Tipo */}
            <Card>
              <CardHeader>
                <CardTitle>Confirmações por Tipo</CardTitle>
                <CardDescription>
                  Distribuição entre EPIs e Treinamentos
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analytics.typeAnalysis}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="type" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar 
                      dataKey="total" 
                      fill={colors.primary}
                      name="Total"
                    />
                    <Bar 
                      dataKey="confirmed" 
                      fill={colors.success}
                      name="Confirmadas"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Top Funcionários e Insights */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Top Funcionários */}
            <Card>
              <CardHeader>
                <CardTitle>Top Funcionários</CardTitle>
                <CardDescription>
                  Funcionários com mais confirmações
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analytics.topEmployees.slice(0, 5).map((emp, index) => (
                    <div key={emp.employee.id} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="flex items-center justify-center w-8 h-8 bg-primary/10 rounded-full">
                          <span className="text-sm font-medium text-primary">
                            {index + 1}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{emp.employee.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {emp.employee.matricula} • {emp.employee.unit}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">{emp.totalConfirmations}</p>
                        <p className="text-sm text-muted-foreground">
                          {emp.confirmationRate}% confirmadas
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Insights Automáticos */}
            <Card>
              <CardHeader>
                <CardTitle>Insights Automáticos</CardTitle>
                <CardDescription>
                  Análises e recomendações do sistema
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {insights.length > 0 ? (
                    insights.slice(0, 3).map((insight, index) => {
                      const Icon = getInsightIcon(insight.type);
                      return (
                        <div 
                          key={index} 
                          className={`p-4 rounded-lg border ${getInsightColor(insight.type)}`}
                        >
                          <div className="flex items-start space-x-3">
                            <Icon className="h-5 w-5 mt-0.5" />
                            <div className="flex-1">
                              <h4 className="font-medium">{insight.title}</h4>
                              <p className="text-sm mt-1">{insight.description}</p>
                              {insight.recommendation && (
                                <p className="text-xs mt-2 font-medium">
                                  💡 {insight.recommendation}
                                </p>
                              )}
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {insight.priority}
                            </Badge>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-8">
                      <Lightbulb className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <p className="text-muted-foreground">
                        Nenhum insight disponível no momento
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Métricas de Performance */}
          <Card>
            <CardHeader>
              <CardTitle>Métricas de Performance</CardTitle>
              <CardDescription>
                Indicadores de saúde e performance do sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {analytics.performance.emailDeliveryRate}%
                  </div>
                  <p className="text-sm text-muted-foreground">Taxa de Entrega de Email</p>
                </div>
                
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {analytics.performance.averageResponseTime}h
                  </div>
                  <p className="text-sm text-muted-foreground">Tempo Médio de Resposta</p>
                </div>
                
                <div className="text-center">
                  <div className="text-2xl font-bold text-purple-600">
                    {analytics.performance.peakHours?.length || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">Horários de Pico</p>
                </div>
                
                <div className="text-center">
                  <div className="text-2xl font-bold text-orange-600">
                    {analytics.performance.deviceAnalysis?.find(d => d.device === 'mobile')?.percentage || 0}%
                  </div>
                  <p className="text-sm text-muted-foreground">Acesso Mobile</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

export default AnalyticsDashboard;
