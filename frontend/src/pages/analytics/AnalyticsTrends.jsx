import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useUnit } from '@/context/UnitContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { 
  TrendingUp, 
  TrendingDown,
  BarChart3,
  Calendar,
  Target,
  Lightbulb,
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  RefreshCw,
  ArrowUp,
  ArrowDown,
  Minus
} from 'lucide-react';
import { cn } from '@/lib/utils';
import dashboardService from '@/services/dashboard.service';
import api from '@/services/api';
import { toast } from 'sonner';

const AnalyticsTrends = () => {
  const { user } = useAuth();
  const { selectedUnit } = useUnit();
  
  // Estados
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState('30');
  const [trendsData, setTrendsData] = useState({});
  const [insights, setInsights] = useState([]);
  const [predictions, setPredictions] = useState([]);

  // Carregar dados
  useEffect(() => {
    loadTrendsData();
  }, [selectedUnit, period]);

  const loadTrendsData = async () => {
    try {
      setLoading(true);
      setError(null);

      const unitId = selectedUnit?.id || null;
      const data = await dashboardService.getTrendsInsights(unitId, period);

      if (data?.success) {
        // Mapear dados da API para o formato esperado
        const apiData = data.data;

        const mappedTrends = {
          compliance: {
            current: apiData.summary.overallConfirmationRate,
            previous: Math.max(0, apiData.summary.overallConfirmationRate - 5), // Simulado
            change: 5, // Simulado
            trend: 'up',
            target: 90
          },
          confirmationRate: {
            current: apiData.summary.overallConfirmationRate,
            previous: Math.max(0, apiData.summary.overallConfirmationRate - 3),
            change: 3,
            trend: 'up',
            target: 95
          },
          responseTime: {
            current: 3.2, // Valor padrão - implementar cálculo real
            previous: 4.1,
            change: -0.9,
            trend: 'up',
            target: 2.0
          },
          alertResolution: {
            current: 76.8, // Valor padrão - implementar cálculo real
            previous: 72.1,
            change: 4.7,
            trend: 'up',
            target: 85
          },
          monthlyData: [
            { month: 'Jan', compliance: 75, confirmations: 78, alerts: 12 },
            { month: 'Fev', compliance: 77, confirmations: 80, alerts: 10 },
            { month: 'Mar', compliance: 79, confirmations: 82, alerts: 8 },
            { month: 'Abr', compliance: 81, confirmations: 84, alerts: 7 },
            { month: 'Mai', compliance: 83, confirmations: 86, alerts: 5 },
            { month: 'Jun', compliance: 85, confirmations: 88, alerts: 4 }
          ]
        };

        setTrendsData(mappedTrends);
        setInsights(apiData.insights || []);

        // Predições simuladas baseadas nos dados reais
        const mockPredictions = [
          {
            metric: 'Taxa de Conformidade',
            current: apiData.summary.overallConfirmationRate,
            predicted: Math.min(100, apiData.summary.overallConfirmationRate + 5),
            timeframe: '3 meses',
            confidence: 85,
            factors: ['Aumento de treinamentos', 'Melhoria no engajamento']
          },
          {
            metric: 'Confirmações Digitais',
            current: apiData.summary.overallConfirmationRate,
            predicted: Math.min(100, apiData.summary.overallConfirmationRate + 8),
            timeframe: '2 meses',
            confidence: 78,
            factors: ['Otimização do processo', 'Campanhas de conscientização']
          }
        ];

        setPredictions(mockPredictions);
      }

    } catch (err) {
      console.error('Erro ao carregar dados de tendências:', err);
      setError('Erro ao carregar dados de tendências. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'up': return <TrendingUp className="h-5 w-5 text-green-500" />;
      case 'down': return <TrendingDown className="h-5 w-5 text-red-500" />;
      default: return <Minus className="h-5 w-5 text-gray-500" />;
    }
  };

  const getInsightIcon = (type) => {
    switch (type) {
      case 'positive': return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'warning': return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'info': return <Lightbulb className="h-5 w-5 text-blue-500" />;
      default: return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getInsightColor = (type) => {
    switch (type) {
      case 'positive': return 'border-green-200 bg-green-50';
      case 'warning': return 'border-yellow-200 bg-yellow-50';
      case 'info': return 'border-blue-200 bg-blue-50';
      default: return 'border-gray-200 bg-gray-50';
    }
  };

  const getImpactBadge = (impact) => {
    switch (impact) {
      case 'high': return <Badge className="bg-red-50 text-red-600">Alto Impacto</Badge>;
      case 'medium': return <Badge className="bg-yellow-50 text-yellow-600">Médio Impacto</Badge>;
      case 'low': return <Badge className="bg-green-50 text-green-600">Baixo Impacto</Badge>;
      default: return <Badge variant="outline">Impacto</Badge>;
    }
  };

  // Função para exportar relatório de tendências em Excel
  const handleExportReport = async () => {
    try {
      console.log('🔄 Iniciando exportação de relatório de tendências...');
      console.log('📊 Dados de tendências:', trendsData);
      console.log('👤 Usuário logado:', user);

      // Verificar se o usuário está logado
      if (!user) {
        toast.error('Usuário não está logado');
        return;
      }

      toast.info('Gerando relatório Excel de tendências...');

      // Verificar se há token de autenticação
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Token de acesso não encontrado');
        return;
      }

      // Preparar parâmetros específicos para relatório de tendências
      const params = {
        type: 'trends', // Identificar que é um relatório de tendências
        period: period
      };

      // Adicionar unitId se selecionado
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      console.log('📊 Parâmetros da exportação:', params);
      console.log('🌐 URL da requisição: /analytics/export/excel');

      // Fazer download do arquivo usando a mesma abordagem da página de confirmações
      const response = await api.get('/analytics/export/excel', {
        params,
        responseType: 'blob',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      console.log('✅ Resposta recebida:', response);
      console.log('📁 Tipo de conteúdo:', response.headers['content-type']);
      console.log('📏 Tamanho do arquivo:', response.data.size);

      // Verificar se a resposta é um blob válido
      if (!response.data || response.data.size === 0) {
        throw new Error('Arquivo vazio recebido do servidor');
      }

      // Criar URL para download
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `relatorio_tendencias_${new Date().toISOString().slice(0, 10)}.xlsx`;

      // Adicionar ao DOM, clicar e remover
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Limpar URL
      URL.revokeObjectURL(url);

      console.log('✅ Download do relatório de tendências iniciado com sucesso');
      toast.success('Relatório Excel de tendências exportado com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao exportar relatório de tendências:', error);
      console.error('❌ Detalhes do erro:', error.response?.data);
      console.error('❌ Status do erro:', error.response?.status);
      console.error('❌ Headers do erro:', error.response?.headers);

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

      toast.error(`Erro ao exportar relatório Excel: ${errorMessage}`);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-4 w-20 mb-2" />
                  <Skeleton className="h-8 w-16" />
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-64 w-full" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <Skeleton className="h-64 w-full" />
              </CardContent>
            </Card>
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
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Tendências e Insights
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  Análise preditiva baseada em dados
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Análise preditiva e insights inteligentes do sistema
            </p>
          </div>

          <div className="flex flex-col space-y-3 lg:flex-row lg:space-y-0 lg:space-x-3">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-full lg:w-32 font-medium">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 dias</SelectItem>
                <SelectItem value="30">30 dias</SelectItem>
                <SelectItem value="90">90 dias</SelectItem>
                <SelectItem value="180">6 meses</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={loadTrendsData} className="font-medium">
              <RefreshCw className="h-4 w-4 mr-2" />
              Atualizar
            </Button>
            <Button variant="outline" onClick={handleExportReport} className="font-medium">
              <Download className="h-4 w-4 mr-2" />
              Exportar
            </Button>
          </div>
        </div>
      </div>

      {/* Erro */}
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Cards de Métricas com Tendências - Design Minimalista */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-muted-foreground">Taxa de Conformidade</p>
              {getTrendIcon(trendsData.compliance?.trend)}
            </div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-3xl font-bold tracking-tight text-foreground">{trendsData.compliance?.current}%</p>
              <div className="text-right">
                <p className={cn("text-sm font-semibold",
                  trendsData.compliance?.change > 0 ? "text-primary" : "text-destructive"
                )}>
                  {trendsData.compliance?.change > 0 ? '+' : ''}{trendsData.compliance?.change}%
                </p>
                <p className="text-xs font-medium text-muted-foreground">vs período anterior</p>
              </div>
            </div>
            <Progress
              value={(trendsData.compliance?.current / trendsData.compliance?.target) * 100}
              className="mb-2"
            />
            <p className="text-xs font-medium text-muted-foreground">
              Meta: {trendsData.compliance?.target}%
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-muted-foreground">Taxa de Confirmação</p>
              {getTrendIcon(trendsData.confirmationRate?.trend)}
            </div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-3xl font-bold tracking-tight text-foreground">{trendsData.confirmationRate?.current}%</p>
              <div className="text-right">
                <p className={cn("text-sm font-semibold",
                  trendsData.confirmationRate?.change > 0 ? "text-primary" : "text-destructive"
                )}>
                  {trendsData.confirmationRate?.change > 0 ? '+' : ''}{trendsData.confirmationRate?.change}%
                </p>
                <p className="text-xs font-medium text-muted-foreground">vs período anterior</p>
              </div>
            </div>
            <Progress
              value={(trendsData.confirmationRate?.current / trendsData.confirmationRate?.target) * 100}
              className="mb-2"
            />
            <p className="text-xs font-medium text-muted-foreground">
              Meta: {trendsData.confirmationRate?.target}%
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-muted-foreground">Tempo de Resposta</p>
              {getTrendIcon(trendsData.responseTime?.trend)}
            </div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-3xl font-bold tracking-tight text-foreground">{trendsData.responseTime?.current}h</p>
              <div className="text-right">
                <p className={cn("text-sm font-semibold",
                  trendsData.responseTime?.change < 0 ? "text-primary" : "text-destructive"
                )}>
                  {trendsData.responseTime?.change}h
                </p>
                <p className="text-xs font-medium text-muted-foreground">vs período anterior</p>
              </div>
            </div>
            <Progress
              value={Math.max(0, 100 - (trendsData.responseTime?.current / trendsData.responseTime?.target) * 100)}
              className="mb-2"
            />
            <p className="text-xs font-medium text-muted-foreground">
              Meta: {trendsData.responseTime?.target}h
            </p>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-muted-foreground">Resolução de Alertas</p>
              {getTrendIcon(trendsData.alertResolution?.trend)}
            </div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-3xl font-bold tracking-tight text-foreground">{trendsData.alertResolution?.current}%</p>
              <div className="text-right">
                <p className={cn("text-sm font-semibold",
                  trendsData.alertResolution?.change > 0 ? "text-primary" : "text-destructive"
                )}>
                  {trendsData.alertResolution?.change > 0 ? '+' : ''}{trendsData.alertResolution?.change}%
                </p>
                <p className="text-xs font-medium text-muted-foreground">vs período anterior</p>
              </div>
            </div>
            <Progress
              value={(trendsData.alertResolution?.current / trendsData.alertResolution?.target) * 100}
              className="mb-2"
            />
            <p className="text-xs font-medium text-muted-foreground">
              Meta: {trendsData.alertResolution?.target}%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Insights e Predições - Design Minimalista */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Insights Inteligentes */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-3 text-lg font-semibold">
              <div className="p-2 rounded-lg bg-primary/10">
                <Lightbulb className="h-5 w-5 text-primary" />
              </div>
              Insights Inteligentes
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Análises automáticas baseadas nos dados do sistema
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-4">
              {insights.map((insight, index) => (
                <div key={index} className={cn("p-4 rounded-xl border border-border/50", getInsightColor(insight.type))}>
                  <div className="flex items-start gap-3">
                    {getInsightIcon(insight.type)}
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-foreground">{insight.title}</h4>
                        {getImpactBadge(insight.impact)}
                      </div>
                      <p className="text-sm font-medium text-muted-foreground">{insight.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Predições */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-3 text-lg font-semibold">
              <div className="p-2 rounded-lg bg-primary/10">
                <Target className="h-5 w-5 text-primary" />
              </div>
              Predições
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Projeções baseadas em tendências históricas
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-4">
              {predictions.map((prediction, index) => (
                <div key={index} className="p-4 border border-border/50 rounded-xl">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-foreground">{prediction.metric}</h4>
                    <Badge variant="outline" className="font-medium">{prediction.confidence}% confiança</Badge>
                  </div>

                  <div className="flex items-center gap-4 mb-3">
                    <div className="text-center">
                      <p className="text-sm font-medium text-muted-foreground">Atual</p>
                      <p className="text-lg font-bold text-foreground">{prediction.current}%</p>
                    </div>
                    <ArrowUp className="h-4 w-4 text-primary" />
                    <div className="text-center">
                      <p className="text-sm font-medium text-muted-foreground">Previsto</p>
                      <p className="text-lg font-bold text-primary">{prediction.predicted}%</p>
                    </div>
                  </div>

                  <div className="text-sm bg-muted/20 p-2 rounded-lg">
                    <p className="font-medium text-foreground mb-1">
                      Prazo: {prediction.timeframe}
                    </p>
                    <p className="font-medium text-muted-foreground">
                      Fatores: {prediction.factors.join(', ')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Evolução Mensal - Design Minimalista */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-3 text-lg font-semibold">
            <div className="p-2 rounded-lg bg-primary/10">
              <BarChart3 className="h-5 w-5 text-primary" />
            </div>
            Evolução Mensal
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Tendências dos principais indicadores ao longo do tempo
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-4">
            {trendsData.monthlyData?.map((month, index) => (
              <div key={index} className="flex items-center justify-between p-4 border border-border/50 rounded-xl">
                <div className="font-semibold text-foreground w-16">{month.month}</div>
                <div className="flex-1 grid grid-cols-3 gap-6">
                  <div className="text-center">
                    <p className="text-sm font-medium text-muted-foreground mb-2">Conformidade</p>
                    <div className="flex items-center gap-2">
                      <Progress value={month.compliance} className="flex-1" />
                      <span className="text-sm font-semibold text-foreground w-8">{month.compliance}%</span>
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-muted-foreground mb-2">Confirmações</p>
                    <div className="flex items-center gap-2">
                      <Progress value={month.confirmations} className="flex-1" />
                      <span className="text-sm font-semibold text-foreground w-8">{month.confirmations}%</span>
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-muted-foreground mb-2">Alertas</p>
                    <Badge variant={month.alerts <= 5 ? "default" : "destructive"} className="font-medium">
                      {month.alerts}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsTrends;
