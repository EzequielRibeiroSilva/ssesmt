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
  MessageCircle,
  CheckCircle,
  Clock,
  XCircle,
  TrendingUp,
  Users,
  AlertTriangle,
  Download,
  RefreshCw,
  Calendar
} from 'lucide-react';
import { cn } from '@/lib/utils';
import dashboardService from '@/services/dashboard.service';
import api from '@/services/api';
import { toast } from 'sonner';

const AnalyticsConfirmations = () => {
  const { user } = useAuth();
  const { selectedUnit } = useUnit();
  
  // Estados
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [period, setPeriod] = useState('30');
  const [confirmationData, setConfirmationData] = useState({});
  const [trends, setTrends] = useState([]);
  const [topEmployees, setTopEmployees] = useState([]);
  const [lowEngagement, setLowEngagement] = useState([]);

  // Carregar dados
  useEffect(() => {
    loadConfirmationAnalytics();
  }, [selectedUnit, period]);

  const loadConfirmationAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      const unitId = selectedUnit?.id || null;
      const data = await dashboardService.getConfirmationsAnalytics(unitId, period);

      if (data?.success) {
        setConfirmationData(data.data);
        setTopEmployees(data.data.topEmployees || []);
        setLowEngagement(data.data.lowEngagement || []);

        // Gerar dados de tendência simulados (implementar quando tiver dados históricos)
        const mockTrends = [
          { date: '2025-06-01', sent: 12, confirmed: 10, rate: 83.3 },
          { date: '2025-06-02', sent: 8, confirmed: 7, rate: 87.5 },
          { date: '2025-06-03', sent: 15, confirmed: 11, rate: 73.3 },
          { date: '2025-06-04', sent: 10, confirmed: 9, rate: 90.0 },
          { date: '2025-06-05', sent: 18, confirmed: 14, rate: 77.8 },
          { date: '2025-06-06', sent: 22, confirmed: 19, rate: 86.4 },
          { date: '2025-06-07', sent: 14, confirmed: 12, rate: 85.7 }
        ];
        setTrends(mockTrends);
      }

    } catch (err) {
      console.error('Erro ao carregar analytics de confirmação:', err);
      setError('Erro ao carregar dados de confirmação. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'confirmed': return 'text-green-600 bg-green-50';
      case 'pending': return 'text-yellow-600 bg-yellow-50';
      case 'expired': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  // Função para exportar relatório de confirmações em Excel
  const handleExportReport = async () => {
    try {
      console.log('🔄 Iniciando exportação de relatório de confirmações...');
      console.log('📊 Dados de confirmações:', confirmationData);
      console.log('👤 Usuário logado:', user);

      // Verificar se o usuário está logado
      if (!user) {
        toast.error('Usuário não está logado');
        return;
      }

      toast.info('Gerando relatório Excel de confirmações...');

      // Verificar se há token de autenticação
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Token de acesso não encontrado');
        return;
      }

      // Preparar parâmetros específicos para relatório de confirmações
      const params = {
        type: 'confirmations', // Identificar que é um relatório de confirmações
        period: period
      };

      // Adicionar unitId se selecionado
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      console.log('📊 Parâmetros da exportação:', params);
      console.log('🌐 URL da requisição: /analytics/export/excel');

      // Fazer download do arquivo usando a mesma abordagem da página de setores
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
      link.download = `relatorio_confirmacoes_${new Date().toISOString().slice(0, 10)}.xlsx`;

      // Adicionar ao DOM, clicar e remover
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Limpar URL
      URL.revokeObjectURL(url);

      console.log('✅ Download do relatório de confirmações iniciado com sucesso');
      toast.success('Relatório Excel de confirmações exportado com sucesso!');
    } catch (error) {
      console.error('❌ Erro ao exportar relatório de confirmações:', error);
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
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Analytics de Confirmação Digital</h1>
          <p className="text-muted-foreground mt-1">
            Análise detalhada do sistema de confirmação por email
          </p>
        </div>
        <div className="flex gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 dias</SelectItem>
              <SelectItem value="30">30 dias</SelectItem>
              <SelectItem value="90">90 dias</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={loadConfirmationAnalytics}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
          <Button variant="outline" onClick={handleExportReport}>
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Erro */}
      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Cards de Métricas Principais */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Mensagens WhatsApp Enviadas</p>
                <p className="text-2xl font-bold">{confirmationData.totalSent}</p>
              </div>
              <MessageCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Confirmados</p>
                <p className="text-2xl font-bold text-green-600">{confirmationData.totalConfirmed}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pendentes</p>
                <p className="text-2xl font-bold text-yellow-600">{confirmationData.totalPending}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Taxa de Confirmação</p>
                <p className="text-2xl font-bold">{confirmationData.confirmationRate}%</p>
              </div>
              <TrendingUp className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos e Análises */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Taxa de Confirmação por Período */}
        <Card>
          <CardHeader>
            <CardTitle>Taxa de Confirmação - Últimos 7 dias</CardTitle>
            <CardDescription>
              Evolução da taxa de confirmação ao longo do tempo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {trends.map((trend, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium">
                      {new Date(trend.date).toLocaleDateString('pt-BR')}
                    </span>
                    <Badge variant="outline">
                      {trend.sent} enviados
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <Progress value={trend.rate} className="w-20" />
                    <span className="text-sm font-medium w-12">
                      {trend.rate.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Padrões de Uso */}
        <Card>
          <CardHeader>
            <CardTitle>Padrões de Confirmação</CardTitle>
            <CardDescription>
              Análise de dispositivos e horários de confirmação
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Dispositivos */}
              <div>
                <h4 className="font-medium mb-3">Por Dispositivo</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Mobile</span>
                    <div className="flex items-center gap-2">
                      <Progress value={confirmationData.deviceBreakdown?.mobile} className="w-20" />
                      <span className="text-sm font-medium w-8">
                        {confirmationData.deviceBreakdown?.mobile}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Desktop</span>
                    <div className="flex items-center gap-2">
                      <Progress value={confirmationData.deviceBreakdown?.desktop} className="w-20" />
                      <span className="text-sm font-medium w-8">
                        {confirmationData.deviceBreakdown?.desktop}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Horários */}
              <div>
                <h4 className="font-medium mb-3">Por Período do Dia</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Manhã (6h-12h)</span>
                    <div className="flex items-center gap-2">
                      <Progress value={confirmationData.timePatterns?.morning} className="w-20" />
                      <span className="text-sm font-medium w-8">
                        {confirmationData.timePatterns?.morning}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Tarde (12h-18h)</span>
                    <div className="flex items-center gap-2">
                      <Progress value={confirmationData.timePatterns?.afternoon} className="w-20" />
                      <span className="text-sm font-medium w-8">
                        {confirmationData.timePatterns?.afternoon}%
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Noite (18h-24h)</span>
                    <div className="flex items-center gap-2">
                      <Progress value={confirmationData.timePatterns?.evening} className="w-20" />
                      <span className="text-sm font-medium w-8">
                        {confirmationData.timePatterns?.evening}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Listas de Funcionários */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Funcionários */}
        <Card>
          <CardHeader>
            <CardTitle>Funcionários com Melhor Engajamento</CardTitle>
            <CardDescription>
              Top 5 funcionários com maior taxa de confirmação
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topEmployees.map((employee, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium">#{index + 1}</span>
                    </div>
                    <div>
                      <p className="font-medium">{employee.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {employee.confirmations} confirmações
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge className="bg-green-50 text-green-600">
                      {employee.rate}%
                    </Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {employee.avgTime}h média
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Baixo Engajamento */}
        <Card>
          <CardHeader>
            <CardTitle>Funcionários com Baixo Engajamento</CardTitle>
            <CardDescription>
              Funcionários que precisam de atenção especial
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {lowEngagement.map((employee, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-500" />
                    <div>
                      <p className="font-medium">{employee.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Última confirmação: {new Date(employee.lastConfirmation).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge className="bg-red-50 text-red-600">
                      {employee.rate}%
                    </Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {employee.confirmations} confirmações
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsConfirmations;
