import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  AlertTriangle, 
  Clock, 
  HardHat, 
  GraduationCap,
  Stethoscope,
  FileText,
  ExternalLink
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CriticalAlerts = ({ data }) => {
  const navigate = useNavigate();
  
  // Dados padrão caso não haja dados
  const defaultData = {
    summary: {
      totalCritical: 0,
      overdue: 0,
      expiringSoon: 0
    },
    breakdown: {
      epis: { overdue: 0, expiring: 0 },
      exams: { overdue: 0, expiring: 0 },
      trainings: { overdue: 0, expiring: 0 },
      programs: { overdue: 0, expiring: 0 }
    },
    topAlerts: []
  };

  const stats = data?.data || defaultData;

  // Configuração dos tipos de alerta
  const alertTypes = [
    {
      key: 'epis',
      label: 'EPIs',
      icon: HardHat,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      route: '/alerts'
    },
    {
      key: 'exams',
      label: 'Exames',
      icon: Stethoscope,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      route: '/alerts'
    },
    {
      key: 'trainings',
      label: 'Treinamentos',
      icon: GraduationCap,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      route: '/alerts'
    },
    {
      key: 'programs',
      label: 'Programas',
      icon: FileText,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      route: '/programas-sst'
    }
  ];

  // Navegar para página de alertas
  const handleViewAllAlerts = () => {
    navigate('/alerts');
  };

  // Calcular total de alertas críticos
  const totalCritical = Object.values(stats.breakdown || {}).reduce(
    (sum, category) => sum + (category.overdue || 0) + (category.expiring || 0), 
    0
  );

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-semibold">Alertas Críticos</CardTitle>
            <CardDescription className="text-muted-foreground">
              Itens que requerem atenção imediata
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleViewAllAlerts}
            className="font-medium"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Ver Todos
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {/* Resumo Geral - Compacto */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="text-center p-3 bg-destructive/5 rounded-lg border border-destructive/10">
            <div className="text-xl font-bold text-destructive">{totalCritical}</div>
            <div className="text-xs font-medium text-destructive/80 mt-1">Total</div>
          </div>
          <div className="text-center p-3 bg-red-50 rounded-lg border border-red-100">
            <div className="text-xl font-bold text-red-600">
              {Object.values(stats.breakdown || {}).reduce((sum, cat) => sum + (cat.overdue || 0), 0)}
            </div>
            <div className="text-xs font-medium text-red-600/80 mt-1">Vencidos</div>
          </div>
          <div className="text-center p-3 bg-orange-50 rounded-lg border border-orange-100">
            <div className="text-xl font-bold text-orange-600">
              {Object.values(stats.breakdown || {}).reduce((sum, cat) => sum + (cat.expiring || 0), 0)}
            </div>
            <div className="text-xs font-medium text-orange-600/80 mt-1">Próximos</div>
          </div>
        </div>

        {/* Breakdown por Categoria */}
        {totalCritical === 0 ? (
          <div className="text-center py-8">
            <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
              <AlertTriangle className="h-8 w-8 text-primary/60" />
            </div>
            <p className="text-lg font-semibold text-foreground">Nenhum alerta crítico</p>
            <p className="text-sm text-muted-foreground mt-2">
              Parabéns! Todos os itens estão em conformidade.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {alertTypes.map((type) => {
              const categoryData = stats.breakdown?.[type.key] || { overdue: 0, expiring: 0 };
              const totalForCategory = (categoryData.overdue || 0) + (categoryData.expiring || 0);
              const Icon = type.icon;

              return (
                <div
                  key={type.key}
                  className={`p-3 border rounded-lg transition-colors ${
                    totalForCategory > 0
                      ? 'border-border/50 hover:bg-muted/30 cursor-pointer'
                      : 'border-border/20 bg-muted/10'
                  }`}
                  onClick={totalForCategory > 0 ? () => navigate(type.route) : undefined}
                >
                  {/* Header com ícone e título */}
                  <div className="flex items-center space-x-2 mb-3">
                    <div className={`p-1.5 rounded-lg ${type.bgColor}`}>
                      <Icon className={`h-4 w-4 ${type.color}`} />
                    </div>
                    <div className="font-medium text-sm text-foreground">{type.label}</div>
                  </div>

                  {/* Métricas */}
                  {totalForCategory === 0 ? (
                    <div className="text-center py-2">
                      <div className="text-sm font-medium text-primary">✓ Em dia</div>
                      <div className="text-xs text-muted-foreground">Nenhum alerta</div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {categoryData.overdue > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Vencidos</span>
                          <Badge variant="destructive" className="text-xs">
                            {categoryData.overdue}
                          </Badge>
                        </div>
                      )}
                      {categoryData.expiring > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground">Próximos</span>
                          <Badge variant="secondary" className="text-xs">
                            {categoryData.expiring}
                          </Badge>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Top 3 Alertas Mais Urgentes */}
        {stats.topAlerts && stats.topAlerts.length > 0 && (
          <div className="mt-6 pt-4 border-t border-border">
            <div className="text-sm font-medium text-foreground mb-3">Mais Urgentes:</div>
            <div className="space-y-2">
              {stats.topAlerts.slice(0, 3).map((alert, index) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2 flex-1 min-w-0">
                    <Clock className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    <span className="truncate">{alert.description}</span>
                  </div>
                  <Badge variant="outline" className="text-xs ml-2">
                    {alert.daysOverdue > 0 ? `${alert.daysOverdue}d atrasado` : `${alert.daysUntilDue}d`}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CriticalAlerts;
