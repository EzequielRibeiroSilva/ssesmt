import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useUnit } from '@/context/UnitContext';

// ShadCN UI Components
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Icons
import {
  Home,
  Users,
  Shield,
  AlertTriangle,
  TrendingUp,
  Calendar,
  RefreshCw,
  Download,
  FileText,
  BarChart3,
  PieChart,
  Clock,
  CheckCircle,
  XCircle,
  Building2
} from 'lucide-react';

// Components
import OverviewCards from '@/components/dashboard/OverviewCards';
import ComplianceChart from '@/components/dashboard/ComplianceChart';
import SectorAnalysis from '@/components/dashboard/SectorAnalysis';
import AlertsTable from '@/components/dashboard/AlertsTable';
import RecentEvents from '@/components/dashboard/RecentEvents';
import EpiRanking from '@/components/dashboard/EpiRanking';
import KPIIndicators from '@/components/dashboard/KPIIndicators';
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
  
  // Dados da dashboard
  const [dashboardData, setDashboardData] = useState({
    overview: null,
    compliance: null,
    trends: null,
    sectors: null,
    epiRanking: null,
    recentEvents: null,
    criticalAlerts: null,
    upcomingExpirations: null,
    kpis: null,
    signatures: null
  });

  // Função para carregar dados da dashboard
  const loadDashboardData = async (showRefreshIndicator = false) => {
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
          overview: null,
          compliance: null,
          trends: null,
          sectors: null,
          epiRanking: null,
          recentEvents: null,
          criticalAlerts: null,
          upcomingExpirations: null,
          kpis: null,
          signatures: null
        });
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const unitId = selectedUnit?.id || null;
      const data = await dashboardService.getDashboardData(unitId, selectedPeriod);
      
      setDashboardData(data);
      setLastUpdate(new Date());
      
    } catch (err) {
      console.error('Erro ao carregar dados da dashboard:', err);
      setError('Erro ao carregar dados da dashboard. Tente novamente.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Carregar dados quando o componente montar ou quando a unidade/período mudar
  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user, selectedUnit, selectedPeriod]);

  // Auto-refresh a cada 5 minutos
  useEffect(() => {
    if (user?.type === 'common') {
      const interval = setInterval(() => {
        loadDashboardData(true);
      }, 5 * 60 * 1000); // 5 minutos

      return () => clearInterval(interval);
    }
  }, [user, selectedUnit, selectedPeriod]);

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
          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
            <span>Painel de controle de segurança do trabalho</span>
            {selectedUnit && (
              <>
                <span>•</span>
                <div className="flex items-center space-x-1">
                  <Building2 className="h-4 w-4" />
                  <span>
                    {isMultiUnit ? `Unidade: ${selectedUnit.name}` : selectedUnit.name}
                  </span>
                  {selectedUnit.isMainUnit && (
                    <Badge variant="secondary" className="text-xs">
                      Matriz
                    </Badge>
                  )}
                </div>
              </>
            )}
            {lastUpdate && (
              <>
                <span>•</span>
                <span>Atualizado: {lastUpdate.toLocaleTimeString('pt-BR')}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center space-x-4">
          {/* Seletor de período */}
          <Select value={selectedPeriod.toString()} onValueChange={(value) => setSelectedPeriod(Number(value))}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Últimos 7 dias</SelectItem>
              <SelectItem value="30">Últimos 30 dias</SelectItem>
              <SelectItem value="90">Últimos 90 dias</SelectItem>
              <SelectItem value="180">Últimos 6 meses</SelectItem>
            </SelectContent>
          </Select>

          {/* Botão de refresh */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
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
        <div className="space-y-6">
          {/* Cards de métricas */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-4 w-24 mb-2" />
                  <Skeleton className="h-8 w-16 mb-2" />
                  <Skeleton className="h-3 w-32" />
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Gráficos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <Skeleton className="h-5 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-64 w-full" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Skeleton className="h-5 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-64 w-full" />
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <>
          {/* Cards de Métricas Principais */}
          <OverviewCards data={dashboardData.overview} />

          {/* Gráficos e Análises */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ComplianceChart data={dashboardData.compliance} period={selectedPeriod} />
            <SectorAnalysis data={dashboardData.sectors} />
          </div>

          {/* Tabelas e Listas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <AlertsTable data={dashboardData.criticalAlerts} />
            <RecentEvents data={dashboardData.recentEvents} />
          </div>

          {/* Indicadores e Ações */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <KPIIndicators data={dashboardData.kpis} />
            <EpiRanking data={dashboardData.epiRanking} />
            <QuickActions 
              unitId={selectedUnit?.id} 
              onRefresh={handleRefresh}
            />
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
