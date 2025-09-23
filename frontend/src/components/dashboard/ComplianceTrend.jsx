import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Minus, BarChart3 } from 'lucide-react';

const ComplianceTrend = ({ data, period = 30, simplified = false }) => {
  // Dados padrão caso não haja dados
  const defaultData = {
    currentRate: 0,
    previousRate: 0,
    trend: 'stable',
    chartData: []
  };

  const stats = data?.data || defaultData;
  
  // Calcular mudança percentual
  const percentageChange = (stats.currentRate || 0) - (stats.previousRate || 0);
  const isPositive = percentageChange > 0;
  const isNegative = percentageChange < 0;

  // Determinar status da tendência
  const getTrendStatus = () => {
    if (isPositive) return {
      variant: 'default',
      label: 'Melhorando',
      icon: TrendingUp,
      color: 'text-green-600'
    };
    if (isNegative) return {
      variant: 'destructive',
      label: 'Piorando',
      icon: TrendingDown,
      color: 'text-red-600'
    };
    return {
      variant: 'secondary',
      label: 'Estável',
      icon: Minus,
      color: 'text-muted-foreground'
    };
  };

  const trendStatus = getTrendStatus();
  const TrendIcon = trendStatus.icon;

  // Função para obter cor baseada na conformidade
  const getComplianceColor = (rate) => {
    if (rate >= 90) return 'text-primary';
    if (rate >= 70) return 'text-muted-foreground';
    return 'text-destructive';
  };

  // Renderizar mini gráfico
  const renderMiniChart = () => {
    const chartData = stats.chartData || [];
    if (chartData.length === 0) {
      // Não renderizar nada quando não há dados
      return null;
    }

    const maxValue = Math.max(...chartData.map(d => d.value));
    const minValue = Math.min(...chartData.map(d => d.value));
    const range = maxValue - minValue || 1;

    return (
      <div className="h-24 flex items-end space-x-1 p-2">
        {chartData.slice(-7).map((item, index) => {
          const height = ((item.value - minValue) / range) * 100;
          const isLast = index === chartData.slice(-7).length - 1;
          
          return (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div
                className={`w-full rounded-t transition-all duration-300 ${
                  isLast ? 'bg-primary' : 'bg-muted'
                }`}
                style={{ height: `${Math.max(height, 10)}%` }}
                title={`${item.label}: ${item.value}%`}
              />
              <div className="text-xs text-muted-foreground mt-1 text-center truncate">
                {item.label}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-semibold">Tendência de Conformidade</CardTitle>
            <CardDescription className="text-muted-foreground">
              Evolução nos últimos {period} dias
            </CardDescription>
          </div>
          <Badge variant={trendStatus.variant} className="font-medium">
            {trendStatus.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {/* Métricas principais */}
        {simplified ? (
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div className="text-center">
              <div className={`text-3xl font-bold tracking-tight ${getComplianceColor(stats.currentRate)}`}>
                {stats.currentRate || 0}%
              </div>
              <div className="text-sm text-muted-foreground">Taxa Atual de Conformidade</div>
            </div>

            <div className="text-center">
              <div className="text-3xl font-bold tracking-tight text-muted-foreground">
                {stats.previousRate || 0}%
              </div>
              <div className="text-sm text-muted-foreground">Período Anterior</div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="text-center">
              <div className={`text-2xl font-bold tracking-tight ${getComplianceColor(stats.currentRate)}`}>
                {stats.currentRate || 0}%
              </div>
              <div className="text-sm text-muted-foreground">Atual</div>
            </div>

            <div className="text-center">
              <div className="text-2xl font-bold tracking-tight text-muted-foreground">
                {stats.previousRate || 0}%
              </div>
              <div className="text-sm text-muted-foreground">Anterior</div>
            </div>

            <div className="text-center">
              <div className={`flex items-center justify-center space-x-1 ${trendStatus.color}`}>
                <TrendIcon className="h-4 w-4" />
                <span className="text-lg font-bold">
                  {percentageChange !== 0 && (percentageChange > 0 ? '+' : '')}{percentageChange.toFixed(1)}%
                </span>
              </div>
              <div className="text-sm text-muted-foreground">Variação</div>
            </div>
          </div>
        )}

        {/* Mini gráfico */}
        <div className="mb-4">
          {renderMiniChart()}
        </div>

        {/* Insights */}
        <div className="space-y-2">
          {stats.currentRate >= 90 && (
            <div className="flex items-center space-x-2 text-sm text-primary">
              <div className="w-2 h-2 bg-primary rounded-full"></div>
              <span>Excelente conformidade mantida</span>
            </div>
          )}
          
          {stats.currentRate < 70 && (
            <div className="flex items-center space-x-2 text-sm text-destructive">
              <div className="w-2 h-2 bg-destructive rounded-full"></div>
              <span>Conformidade abaixo do ideal</span>
            </div>
          )}
          
          {isPositive && (
            <div className="flex items-center space-x-2 text-sm text-green-600">
              <div className="w-2 h-2 bg-green-600 rounded-full"></div>
              <span>Tendência de melhoria</span>
            </div>
          )}
          
          {isNegative && (
            <div className="flex items-center space-x-2 text-sm text-red-600">
              <div className="w-2 h-2 bg-red-600 rounded-full"></div>
              <span>Requer atenção especial</span>
            </div>
          )}
          
          {!isPositive && !isNegative && (
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <div className="w-2 h-2 bg-muted-foreground rounded-full"></div>
              <span>Conformidade estável</span>
            </div>
          )}
        </div>

        {/* Meta de conformidade */}
        <div className="mt-4 pt-4 border-t border-border">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Meta de conformidade:</span>
            <span className="font-semibold text-primary">≥ 90%</span>
          </div>
          <div className="flex items-center justify-between text-sm mt-1">
            <span className="text-muted-foreground">Distância da meta:</span>
            <span className={`font-semibold ${
              (stats.currentRate || 0) >= 90 ? 'text-primary' : 'text-destructive'
            }`}>
              {(stats.currentRate || 0) >= 90 
                ? `+${((stats.currentRate || 0) - 90).toFixed(1)}%`
                : `-${(90 - (stats.currentRate || 0)).toFixed(1)}%`
              }
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ComplianceTrend;
