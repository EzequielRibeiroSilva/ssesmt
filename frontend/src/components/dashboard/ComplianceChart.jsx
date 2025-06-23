import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

const ComplianceChart = ({ data, period }) => {
  // Dados padrão caso não haja dados
  const defaultData = {
    currentRate: 0,
    previousRate: 0,
    trend: 'stable',
    dailyData: [],
    weeklyData: [],
    monthlyData: []
  };

  const stats = data?.data || defaultData;
  
  // Calcular mudança percentual
  const percentageChange = stats.currentRate - stats.previousRate;
  const isPositive = percentageChange > 0;
  const isNegative = percentageChange < 0;

  // Determinar dados para exibir baseado no período
  const getChartData = () => {
    if (period <= 7) return stats.dailyData || [];
    if (period <= 30) return stats.weeklyData || [];
    return stats.monthlyData || [];
  };

  const chartData = getChartData();

  // Função para renderizar gráfico simples com CSS
  const renderSimpleChart = () => {
    if (!chartData.length) {
      return (
        <div className="h-48 flex items-center justify-center text-muted-foreground">
          <div className="text-center">
            <div className="text-4xl mb-2">📊</div>
            <p>Dados insuficientes para gráfico</p>
          </div>
        </div>
      );
    }

    const maxValue = Math.max(...chartData.map(d => d.value));
    const minValue = Math.min(...chartData.map(d => d.value));
    const range = maxValue - minValue || 1;

    return (
      <div className="h-48 flex items-end space-x-1 p-4">
        {chartData.map((item, index) => {
          const height = ((item.value - minValue) / range) * 100;
          const isLast = index === chartData.length - 1;
          
          return (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div
                className={`w-full rounded-t transition-all duration-300 ${
                  isLast ? 'bg-primary' : 'bg-muted'
                }`}
                style={{ height: `${Math.max(height, 5)}%` }}
                title={`${item.label}: ${item.value}%`}
              />
              <div className="text-xs text-muted-foreground mt-1 text-center">
                {item.label}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  // Função para obter cor baseada na taxa de conformidade
  const getComplianceColor = (rate) => {
    if (rate >= 90) return 'text-green-600';
    if (rate >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getComplianceStatus = (rate) => {
    if (rate >= 90) return { label: 'Excelente', variant: 'default' };
    if (rate >= 70) return { label: 'Boa', variant: 'secondary' };
    return { label: 'Crítica', variant: 'destructive' };
  };

  const status = getComplianceStatus(stats.currentRate);

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-semibold">Tendência de Conformidade</CardTitle>
            <CardDescription className="text-muted-foreground">
              Taxa de conformidade de EPIs nos últimos {period} dias
            </CardDescription>
          </div>
          <Badge variant={status.variant} className="font-medium">
            {status.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {/* Métricas principais */}
        <div className="grid grid-cols-3 gap-6 mb-8">
          <div className="text-center">
            <div className={`text-3xl font-bold tracking-tight ${getComplianceColor(stats.currentRate)}`}>
              {stats.currentRate}%
            </div>
            <div className="text-sm font-medium text-muted-foreground mt-1">Taxa Atual</div>
          </div>
          
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2">
              {isPositive && <TrendingUp className="h-5 w-5 text-primary" />}
              {isNegative && <TrendingDown className="h-5 w-5 text-destructive" />}
              {!isPositive && !isNegative && <Minus className="h-5 w-5 text-muted-foreground" />}
              <span className={`text-lg font-semibold ${
                isPositive ? 'text-primary' : isNegative ? 'text-destructive' : 'text-muted-foreground'
              }`}>
                {isPositive ? '+' : ''}{percentageChange.toFixed(1)}%
              </span>
            </div>
            <div className="text-sm font-medium text-muted-foreground mt-1">Variação</div>
          </div>

          <div className="text-center">
            <div className="text-3xl font-bold tracking-tight text-muted-foreground">
              {stats.previousRate}%
            </div>
            <div className="text-sm font-medium text-muted-foreground mt-1">Período Anterior</div>
          </div>
        </div>

        {/* Gráfico */}
        {renderSimpleChart()}

        {/* Indicadores de status */}
        <div className="mt-8 pt-6 border-t border-border/50">
          <div className="grid grid-cols-3 gap-6 text-center">
            <div className="p-3 rounded-lg bg-primary/5">
              <div className="text-sm font-semibold text-primary">≥ 90%</div>
              <div className="text-xs font-medium text-muted-foreground mt-1">Excelente</div>
            </div>
            <div className="p-3 rounded-lg bg-muted/30">
              <div className="text-sm font-semibold text-muted-foreground">70-89%</div>
              <div className="text-xs font-medium text-muted-foreground mt-1">Boa</div>
            </div>
            <div className="p-3 rounded-lg bg-destructive/5">
              <div className="text-sm font-semibold text-destructive">&lt; 70%</div>
              <div className="text-xs font-medium text-muted-foreground mt-1">Crítica</div>
            </div>
          </div>
        </div>

        {/* Informações adicionais */}
        {stats.insights && stats.insights.length > 0 && (
          <div className="mt-4 pt-4 border-t border-border">
            <h4 className="text-sm font-medium mb-2">Insights</h4>
            <ul className="space-y-1">
              {stats.insights.map((insight, index) => (
                <li key={index} className="text-xs text-muted-foreground flex items-start">
                  <span className="mr-2">•</span>
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ComplianceChart;
