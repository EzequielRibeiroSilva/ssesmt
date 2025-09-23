import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  CheckCircle,
  AlertTriangle,
  Clock
} from 'lucide-react';

const ComplianceOverview = ({ data }) => {
  // Dados padrão caso não haja dados
  const defaultData = {
    overallScore: 0,
    previousScore: 0,
    trend: 'stable',
    status: 'critical',
    breakdown: {
      epis: { compliant: 0, total: 0 },
      exams: { compliant: 0, total: 0 },
      trainings: { compliant: 0, total: 0 },
      programs: { compliant: 0, total: 0 }
    }
  };

  const stats = data?.data || defaultData;
  
  // Calcular score geral baseado nos dados reais
  const calculateOverallScore = () => {
    const { breakdown } = stats;
    const categories = [
      breakdown.epis,
      breakdown.exams, 
      breakdown.trainings,
      breakdown.programs
    ];
    
    const totalCompliant = categories.reduce((sum, cat) => sum + (cat.compliant || 0), 0);
    const totalItems = categories.reduce((sum, cat) => sum + (cat.total || 0), 0);
    
    return totalItems > 0 ? Math.round((totalCompliant / totalItems) * 100) : 0;
  };

  const overallScore = calculateOverallScore();
  const scoreChange = overallScore - (stats.previousScore || 0);
  
  // Verificar se há dados para exibir
  const hasData = () => {
    const { breakdown } = stats;
    const totalItems = Object.values(breakdown).reduce((sum, cat) => sum + (cat.total || 0), 0);
    return totalItems > 0;
  };

  const dataExists = hasData();

  // Determinar status baseado no score
  const getComplianceStatus = (score) => {
    if (!dataExists) return {
      label: 'Sem Dados',
      variant: 'outline',
      color: 'text-muted-foreground',
      bgColor: 'bg-muted/20',
      icon: Clock
    };
    if (score >= 90) return {
      label: 'Excelente',
      variant: 'default',
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      icon: CheckCircle
    };
    if (score >= 70) return {
      label: 'Bom',
      variant: 'secondary',
      color: 'text-muted-foreground',
      bgColor: 'bg-muted/30',
      icon: Clock
    };
    return {
      label: 'Crítico',
      variant: 'destructive',
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
      icon: AlertTriangle
    };
  };

  const status = getComplianceStatus(overallScore);
  const StatusIcon = status.icon;

  // Ícone de tendência
  const getTrendIcon = () => {
    if (scoreChange > 0) return { icon: TrendingUp, color: 'text-green-600', label: 'Melhorando' };
    if (scoreChange < 0) return { icon: TrendingDown, color: 'text-red-600', label: 'Piorando' };
    return { icon: Minus, color: 'text-muted-foreground', label: 'Estável' };
  };

  const trend = getTrendIcon();
  const TrendIcon = trend.icon;

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-semibold">Conformidade Geral</CardTitle>
            <CardDescription className="text-muted-foreground">
              Visão consolidada da unidade selecionada
            </CardDescription>
          </div>
          <div className="flex items-center space-x-3">
            <div className={`p-3 rounded-full ${status.bgColor}`}>
              <StatusIcon className={`h-6 w-6 ${status.color}`} />
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {!dataExists ? (
          /* Mensagem quando não há dados */
          <div className="text-center py-8">
            <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">Nenhum dado disponível</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Cadastre colaboradores e EPIs para visualizar a conformidade
            </p>
            <Badge variant="outline" className="text-sm">
              Sistema configurado
            </Badge>
          </div>
        ) : (
          <>
            {/* Score Principal */}
            <div className="text-center mb-6">
              <div className={`text-5xl font-bold tracking-tight ${status.color} mb-2`}>
                {overallScore}%
              </div>
              <Badge variant={status.variant} className="text-sm font-medium mb-3">
                {status.label}
              </Badge>

              {/* Tendência */}
              <div className="flex items-center justify-center space-x-2">
                <TrendIcon className={`h-4 w-4 ${trend.color}`} />
                <span className={`text-sm font-medium ${trend.color}`}>
                  {scoreChange !== 0 && (scoreChange > 0 ? '+' : '')}{scoreChange}% {trend.label}
                </span>
              </div>
            </div>

            {/* Barra de Progresso Geral */}
            <div className="mb-6">
              <Progress value={overallScore} className="h-3" />
            </div>

            {/* Breakdown por Categoria - Layout Horizontal Otimizado */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="text-center p-3 bg-blue-50/80 rounded-lg border border-blue-100/50">
                <div className="text-lg font-bold text-blue-700">
                  {stats.breakdown?.epis?.compliant || 0}/{stats.breakdown?.epis?.total || 0}
                </div>
                <div className="text-xs font-medium text-blue-600/80">EPIs</div>
              </div>

              <div className="text-center p-3 bg-green-50/80 rounded-lg border border-green-100/50">
                <div className="text-lg font-bold text-green-700">
                  {stats.breakdown?.exams?.compliant || 0}/{stats.breakdown?.exams?.total || 0}
                </div>
                <div className="text-xs font-medium text-green-600/80">Exames</div>
              </div>

              <div className="text-center p-3 bg-purple-50/80 rounded-lg border border-purple-100/50">
                <div className="text-lg font-bold text-purple-700">
                  {stats.breakdown?.trainings?.compliant || 0}/{stats.breakdown?.trainings?.total || 0}
                </div>
                <div className="text-xs font-medium text-purple-600/80">Treinamentos</div>
              </div>

              <div className="text-center p-3 bg-orange-50/80 rounded-lg border border-orange-100/50">
                <div className="text-lg font-bold text-orange-700">
                  {stats.breakdown?.programs?.compliant || 0}/{stats.breakdown?.programs?.total || 0}
                </div>
                <div className="text-xs font-medium text-orange-600/80">Programas</div>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default ComplianceOverview;
