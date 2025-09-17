import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useUnit } from '@/context/UnitContext';

// ShadCN UI Components
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Icons
import {
  Home,
  AlertTriangle,
  RefreshCw,
  BarChart3,
  Building2
} from 'lucide-react';

// New Dashboard Components - Redesigned
import ComplianceOverview from '@/components/dashboard/ComplianceOverview';
import CriticalAlerts from '@/components/dashboard/CriticalAlerts';
import PendenciesGrid from '@/components/dashboard/PendenciesGrid';
import ComplianceTrend from '@/components/dashboard/ComplianceTrend';
import RecentActivity from '@/components/dashboard/RecentActivity';
import QuickActions from '@/components/dashboard/QuickActions';

// Services
import dashboardService from '@/services/dashboard.service';

const Dashboard = () => {
  const { user } = useAuth();
  const { selectedUnit, isMultiUnit } = useUnit();
  
  // Estados
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState(30);
  const [lastUpdate, setLastUpdate] = useState(null);
  
  // Dados da dashboard - Estrutura simplificada
  const [dashboardData, setDashboardData] = useState({
    complianceOverview: null,
    criticalAlerts: null,
    pendencies: null,
    complianceTrend: null,
    recentActivity: null
  });

  // Função para carregar dados do novo dashboard
  const loadNewDashboardData = async (unitId, period) => {
    try {
      console.log('🎯 Carregando dados consolidados do dashboard...');

      // Usar o novo endpoint consolidado
      const response = await dashboardService.getConsolidatedDashboard(unitId, period);

      if (response.success) {
        // Estruturar dados para os componentes
        return {
          complianceOverview: { data: response.data.complianceOverview },
          criticalAlerts: { data: response.data.criticalAlerts },
          pendencies: { data: response.data.pendencies },
          complianceTrend: { data: response.data.complianceTrend },
          recentActivity: { data: response.data.recentActivity }
        };
      } else {
        throw new Error(response.message || 'Erro ao carregar dados');
      }
    } catch (error) {
      console.error('Erro ao carregar dados do dashboard:', error);
      throw error;
    }
  };

  // Função para carregar dados da dashboard
  const loadDashboardData = useCallback(async (showRefreshIndicator = false) => {
    try {
      if (showRefreshIndicator) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      // Para usuários master, não carregamos dados operacionais
      if (user?.type === 'master') {
        setDashboardData({
          complianceOverview: null,
          criticalAlerts: null,
          pendencies: null,
          complianceTrend: null,
          recentActivity: null
        });
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const unitId = selectedUnit?.id || null;

      // Carregar dados consolidados para o novo dashboard
      const data = await loadNewDashboardData(unitId, selectedPeriod);

      setDashboardData(data);
      setLastUpdate(new Date());
      
    } catch (err) {
      console.error('Erro ao carregar dados da dashboard:', err);
      setError('Erro ao carregar dados da dashboard. Tente novamente.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, selectedUnit, selectedPeriod]);

  // Carregar dados quando o componente montar ou quando a unidade/período mudar
  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user, selectedUnit, selectedPeriod, loadDashboardData]);

  // Auto-refresh a cada 5 minutos
  useEffect(() => {
    if (user?.type === 'common') {
      const interval = setInterval(() => {
        loadDashboardData(true);
      }, 5 * 60 * 1000); // 5 minutos

      return () => clearInterval(interval);
    }
  }, [user, selectedUnit, selectedPeriod, loadDashboardData]);

  // Função para refresh manual
  const handleRefresh = () => {
    loadDashboardData(true);
  };

  // Se for usuário master, mostrar mensagem específica
  if (user?.type === 'master') {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Home className="h-5 w-5 text-muted-foreground" />
              <h1 className="text-2xl font-semibold tracking-tight">
                Dashboard
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Painel de controle do sistema
            </p>
          </div>
        </div>

        {/* Mensagem para usuários master */}
        <Card>
          <CardContent className="p-8 text-center">
            <div className="flex flex-col items-center space-y-4">
              <div className="p-4 bg-muted rounded-full">
                <BarChart3 className="h-8 w-8 text-muted-foreground" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold">Dashboard Operacional</h3>
                <p className="text-muted-foreground max-w-md">
                  Este dashboard é destinado aos técnicos de segurança do trabalho. 
                  Como usuário master, acesse o Dashboard Master para gerenciar empresas e usuários.
                </p>
              </div>
              <Button 
                onClick={() => window.location.href = '/master-dashboard'}
                className="mt-4"
              >
                Ir para Dashboard Master
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header - Design Minimalista */}
      <div className="space-y-6">
        {/* Title Section */}
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Home className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Visão Geral
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  Dashboard operacional do sistema
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Painel de controle de segurança do trabalho
            </p>
          </div>

          {/* Controls - Mobile Stack */}
          <div className="flex flex-col space-y-3 lg:flex-row lg:items-center lg:space-y-0 lg:space-x-4">
            {/* Period Selector */}
            <div className="w-full lg:w-auto">
              <Select value={selectedPeriod.toString()} onValueChange={(value) => setSelectedPeriod(Number(value))}>
                <SelectTrigger className="w-full lg:w-40 font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Últimos 7 dias</SelectItem>
                  <SelectItem value="30">Últimos 30 dias</SelectItem>
                  <SelectItem value="90">Últimos 90 dias</SelectItem>
                  <SelectItem value="180">Últimos 6 meses</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Refresh Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing}
              className="w-full lg:w-auto font-medium"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>
        </div>

        {/* Unit Info - Design Minimalista */}
        {selectedUnit && (
          <div className="flex flex-wrap items-center gap-3 text-sm bg-primary/5 rounded-xl p-4">
            <div className="flex items-center space-x-2">
              <div className="p-1.5 rounded-md bg-primary/10">
                <Building2 className="h-4 w-4 text-primary" />
              </div>
              <span className="font-semibold text-foreground">
                {isMultiUnit ? `Unidade: ${selectedUnit.name}` : selectedUnit.name}
              </span>
              {selectedUnit.isMainUnit && (
                <Badge variant="secondary" className="text-xs font-medium">
                  Matriz
                </Badge>
              )}
            </div>
            {lastUpdate && (
              <div className="flex items-center space-x-2 text-muted-foreground">
                <span>•</span>
                <span className="font-medium">Atualizado: {lastUpdate.toLocaleTimeString('pt-BR')}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Erro */}
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="space-y-4 lg:space-y-6">
          {/* Cards de métricas - Mobile Optimized */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="border-0 shadow-sm">
                <CardContent className="p-4 lg:p-6">
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-6 lg:h-8 w-16 mb-2" />
                  <Skeleton className="h-3 w-32" />
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Gráficos - Mobile Optimized */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <Skeleton className="h-5 w-48" />
              </CardHeader>
              <CardContent className="pt-0">
                <Skeleton className="h-48 lg:h-64 w-full" />
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <Skeleton className="h-5 w-48" />
              </CardHeader>
              <CardContent className="pt-0">
                <Skeleton className="h-48 lg:h-64 w-full" />
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* 1. INDICADOR GERAL DE CONFORMIDADE */}
          <ComplianceOverview data={dashboardData.complianceOverview} />

          {/* 2. SEÇÃO PRINCIPAL: ALERTAS CRÍTICOS + PENDÊNCIAS */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Alertas Críticos */}
            <CriticalAlerts data={dashboardData.criticalAlerts} />

            {/* Pendências Consolidadas */}
            <PendenciesGrid data={dashboardData.pendencies} />
          </div>

          {/* 3. SEÇÃO SECUNDÁRIA: TENDÊNCIA + ATIVIDADES */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Tendência de Conformidade */}
            <ComplianceTrend
              data={dashboardData.complianceTrend}
              period={selectedPeriod}
            />

            {/* Atividades Recentes */}
            <RecentActivity data={dashboardData.recentActivity} />
          </div>

          {/* 4. AÇÕES RÁPIDAS (Mantido do layout anterior) */}
          <div className="max-w-md">
            <QuickActions
              unitId={selectedUnit?.id}
              onRefresh={handleRefresh}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
