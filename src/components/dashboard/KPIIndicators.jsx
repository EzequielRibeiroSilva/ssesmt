import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Clock,
  CheckCircle,
  AlertTriangle,
  Zap
} from 'lucide-react';

const KPIIndicators = ({ data }) => {
  // Dados padrão caso não haja dados
  const defaultData = {
    complianceRate: 0,
    averageReplacementTime: 0,
    onTimeDeliveryRate: 0,
    employeesPerTechnician: 0,
    deliveriesVsPlanned: 0,
    alertResolutionRate: 0,
    trends: {
      compliance: 'stable',
      replacementTime: 'stable',
      onTimeDelivery: 'stable',
      alertResolution: 'stable'
    },
    targets: {
      compliance: 95,
      replacementTime: 7,
      onTimeDelivery: 90,
      alertResolution: 85
    }
  };

  const stats = data?.data || defaultData;

  // Função para obter cor baseada no valor e meta
  const getPerformanceColor = (value, target, isReverse = false) => {
    const percentage = isReverse ? (target / value) * 100 : (value / target) * 100;
    if (percentage >= 100) return 'text-green-600';
    if (percentage >= 80) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Função para obter ícone de tendência
  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'up':
        return { icon: TrendingUp, color: 'text-green-600' };
      case 'down':
        return { icon: TrendingDown, color: 'text-red-600' };
      default:
        return { icon: Target, color: 'text-gray-600' };
    }
  };

  // Função para obter status baseado na performance
  const getPerformanceStatus = (value, target, isReverse = false) => {
    const percentage = isReverse ? (target / value) * 100 : (value / target) * 100;
    if (percentage >= 100) return { variant: 'default', label: 'Excelente' };
    if (percentage >= 80) return { variant: 'secondary', label: 'Bom' };
    return { variant: 'destructive', label: 'Crítico' };
  };

  const kpis = [
    {
      title: 'Taxa de Conformidade',
      value: `${stats.complianceRate || 0}%`,
      target: `${stats.targets?.compliance || 95}%`,
      progress: Math.min((stats.complianceRate / (stats.targets?.compliance || 95)) * 100, 100),
      trend: stats.trends?.compliance || 'stable',
      icon: CheckCircle,
      description: 'Colaboradores com EPIs em dia',
      color: getPerformanceColor(stats.complianceRate, stats.targets?.compliance || 95),
      status: getPerformanceStatus(stats.complianceRate, stats.targets?.compliance || 95)
    },
    {
      title: 'Tempo Médio de Reposição',
      value: `${stats.averageReplacementTime || 0} dias`,
      target: `≤ ${stats.targets?.replacementTime || 7} dias`,
      progress: Math.min(((stats.targets?.replacementTime || 7) / Math.max(stats.averageReplacementTime || 1, 1)) * 100, 100),
      trend: stats.trends?.replacementTime || 'stable',
      icon: Clock,
      description: 'Entre vencimento e nova entrega',
      color: getPerformanceColor(stats.averageReplacementTime, stats.targets?.replacementTime || 7, true),
      status: getPerformanceStatus(stats.averageReplacementTime, stats.targets?.replacementTime || 7, true)
    },
    {
      title: 'Entregas no Prazo',
      value: `${stats.onTimeDeliveryRate || 0}%`,
      target: `${stats.targets?.onTimeDelivery || 90}%`,
      progress: Math.min((stats.onTimeDeliveryRate / (stats.targets?.onTimeDelivery || 90)) * 100, 100),
      trend: stats.trends?.onTimeDelivery || 'stable',
      icon: Target,
      description: 'Entregas realizadas no prazo',
      color: getPerformanceColor(stats.onTimeDeliveryRate, stats.targets?.onTimeDelivery || 90),
      status: getPerformanceStatus(stats.onTimeDeliveryRate, stats.targets?.onTimeDelivery || 90)
    },
    {
      title: 'Resolução de Alertas',
      value: `${stats.alertResolutionRate || 0}%`,
      target: `${stats.targets?.alertResolution || 85}%`,
      progress: Math.min((stats.alertResolutionRate / (stats.targets?.alertResolution || 85)) * 100, 100),
      trend: stats.trends?.alertResolution || 'stable',
      icon: AlertTriangle,
      description: 'Alertas resolvidos no período',
      color: getPerformanceColor(stats.alertResolutionRate, stats.targets?.alertResolution || 85),
      status: getPerformanceStatus(stats.alertResolutionRate, stats.targets?.alertResolution || 85)
    }
  ];

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold flex items-center space-x-2">
          <div className="p-1.5 rounded-lg bg-primary/10">
            <BarChart3 className="h-4 w-4 text-primary" />
          </div>
          <span>KPIs</span>
        </CardTitle>
        <CardDescription className="text-muted-foreground">
          Indicadores de performance
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="space-y-4">
          {kpis.slice(0, 3).map((kpi, index) => {
            const Icon = kpi.icon;
            const trendIcon = getTrendIcon(kpi.trend);
            const TrendIcon = trendIcon.icon;
            
            return (
              <div key={index} className="p-3 border border-border/50 rounded-xl">
                {/* Header compacto */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <Icon className={`h-4 w-4 ${kpi.color}`} />
                    <span className="font-semibold text-sm text-foreground">{kpi.title}</span>
                  </div>
                  <Badge variant={kpi.status.variant} className="text-xs font-medium">
                    {kpi.status.label}
                  </Badge>
                </div>

                {/* Valor e progresso */}
                <div className="flex items-center justify-between mb-2">
                  <div className={`text-xl font-bold ${kpi.color}`}>
                    {kpi.value}
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-foreground">
                      {Math.round(kpi.progress)}%
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Meta: {kpi.target}
                    </div>
                  </div>
                </div>

                {/* Barra de progresso */}
                <Progress value={kpi.progress} className="h-2" />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default KPIIndicators;
