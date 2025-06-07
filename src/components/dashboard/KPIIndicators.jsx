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
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center space-x-2">
          <BarChart3 className="h-5 w-5 text-blue-600" />
          <span>Indicadores de Performance</span>
        </CardTitle>
        <CardDescription>
          KPIs de segurança e eficiência operacional
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {kpis.map((kpi, index) => {
            const Icon = kpi.icon;
            const trendIcon = getTrendIcon(kpi.trend);
            const TrendIcon = trendIcon.icon;
            
            return (
              <div key={index} className="space-y-3">
                {/* Header do KPI */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Icon className={`h-4 w-4 ${kpi.color}`} />
                    <span className="font-medium text-sm">{kpi.title}</span>
                    <Badge variant={kpi.status.variant} className="text-xs">
                      {kpi.status.label}
                    </Badge>
                  </div>
                  <div className="flex items-center space-x-1">
                    <TrendIcon className={`h-3 w-3 ${trendIcon.color}`} />
                  </div>
                </div>

                {/* Valor e Meta */}
                <div className="flex items-center justify-between">
                  <div>
                    <div className={`text-lg font-bold ${kpi.color}`}>
                      {kpi.value}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Meta: {kpi.target}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">
                      {Math.round(kpi.progress)}%
                    </div>
                    <div className="text-xs text-muted-foreground">
                      da meta
                    </div>
                  </div>
                </div>

                {/* Barra de Progresso */}
                <div>
                  <Progress value={kpi.progress} className="h-2" />
                </div>

                {/* Descrição */}
                <div className="text-xs text-muted-foreground">
                  {kpi.description}
                </div>
              </div>
            );
          })}
        </div>

        {/* Métricas Adicionais */}
        <div className="mt-6 pt-4 border-t border-border">
          <h4 className="text-sm font-medium mb-3">Métricas Operacionais</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-lg font-bold text-blue-600">
                {stats.employeesPerTechnician || 0}
              </div>
              <div className="text-xs text-blue-600">Colaboradores/Técnico</div>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg">
              <div className="text-lg font-bold text-purple-600">
                {stats.deliveriesVsPlanned || 0}%
              </div>
              <div className="text-xs text-purple-600">Entregas vs Planejado</div>
            </div>
          </div>
        </div>

        {/* Insights e Recomendações */}
        <div className="mt-4 pt-4 border-t border-border">
          <h4 className="text-sm font-medium mb-2">Insights</h4>
          <div className="space-y-1 text-xs text-muted-foreground">
            {stats.complianceRate >= 95 && (
              <div className="flex items-center space-x-1">
                <CheckCircle className="h-3 w-3 text-green-600" />
                <span>Excelente taxa de conformidade mantida</span>
              </div>
            )}
            {stats.complianceRate < 70 && (
              <div className="flex items-center space-x-1">
                <AlertTriangle className="h-3 w-3 text-red-600" />
                <span>Taxa de conformidade crítica - ação imediata necessária</span>
              </div>
            )}
            {stats.averageReplacementTime > 14 && (
              <div className="flex items-center space-x-1">
                <Clock className="h-3 w-3 text-yellow-600" />
                <span>Tempo de reposição acima do ideal - revisar processo</span>
              </div>
            )}
            {stats.onTimeDeliveryRate >= 95 && (
              <div className="flex items-center space-x-1">
                <Target className="h-3 w-3 text-green-600" />
                <span>Excelente pontualidade nas entregas</span>
              </div>
            )}
            {stats.alertResolutionRate < 70 && (
              <div className="flex items-center space-x-1">
                <Zap className="h-3 w-3 text-red-600" />
                <span>Muitos alertas pendentes - priorizar resolução</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default KPIIndicators;
