import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Shield,
  AlertTriangle,
  TrendingUp,
  CheckCircle,
  Clock,
  XCircle,
  GraduationCap
} from 'lucide-react';

const OverviewCards = ({ data }) => {
  // Dados padrão caso não haja dados
  const defaultData = {
    totalEmployees: 0,
    activeEmployees: 0,
    awayEmployees: 0,
    terminatedEmployees: 0,
    complianceRate: 0,
    totalEpis: 0,
    deliveriesToday: 0,
    deliveriesWeek: 0,
    deliveriesMonth: 0,
    criticalAlerts: 0,
    expiredEpis: 0,
    expiringIn7Days: 0,
    expiringIn30Days: 0,
    // NOVAS ESTATÍSTICAS DE TREINAMENTOS
    totalTrainings: 0,
    trainingDeliveriesToday: 0,
    trainingDeliveriesWeek: 0,
    trainingDeliveriesMonth: 0,
    criticalTrainingAlerts: 0,
    expiredTrainings: 0,
    trainingsExpiringIn7Days: 0,
    trainingsExpiringIn30Days: 0
  };

  const stats = data?.data || defaultData;

  const cards = [
    {
      title: 'Colaboradores Ativos',
      value: stats.activeEmployees || 0,
      subtitle: `${stats.totalEmployees || 0} total`,
      icon: Users,
      color: 'text-foreground',
      bgColor: 'bg-primary/10',
      iconColor: 'text-primary',
      details: [
        { label: 'Ativos', value: stats.activeEmployees || 0, color: 'text-primary' },
        { label: 'Afastados', value: stats.awayEmployees || 0, color: 'text-muted-foreground' },
        { label: 'Desligados', value: stats.terminatedEmployees || 0, color: 'text-muted-foreground' }
      ]
    },
    {
      title: 'Conformidade de EPIs',
      value: `${stats.complianceRate || 0}%`,
      subtitle: `${stats.totalEpis || 0} EPIs ativos`,
      icon: Shield,
      color: stats.complianceRate >= 90 ? 'text-primary' : stats.complianceRate >= 70 ? 'text-muted-foreground' : 'text-destructive',
      bgColor: stats.complianceRate >= 90 ? 'bg-primary/10' : stats.complianceRate >= 70 ? 'bg-muted/50' : 'bg-destructive/10',
      iconColor: stats.complianceRate >= 90 ? 'text-primary' : stats.complianceRate >= 70 ? 'text-muted-foreground' : 'text-destructive',
      badge: stats.complianceRate >= 90 ? 'Excelente' : stats.complianceRate >= 70 ? 'Boa' : 'Crítica',
      badgeVariant: stats.complianceRate >= 90 ? 'default' : stats.complianceRate >= 70 ? 'secondary' : 'destructive'
    },
    {
      title: 'Alertas Críticos',
      value: (stats.criticalAlerts || 0) + (stats.criticalTrainingAlerts || 0),
      subtitle: 'EPIs + Treinamentos',
      icon: AlertTriangle,
      color: ((stats.criticalAlerts || 0) + (stats.criticalTrainingAlerts || 0)) > 0 ? 'text-destructive' : 'text-primary',
      bgColor: ((stats.criticalAlerts || 0) + (stats.criticalTrainingAlerts || 0)) > 0 ? 'bg-destructive/10' : 'bg-primary/10',
      iconColor: ((stats.criticalAlerts || 0) + (stats.criticalTrainingAlerts || 0)) > 0 ? 'text-destructive' : 'text-primary',
      details: [
        { label: 'EPIs vencidos', value: stats.expiredEpis || 0, color: 'text-destructive' },
        { label: 'Treinamentos vencidos', value: stats.expiredTrainings || 0, color: 'text-destructive' },
        { label: 'EPIs (7 dias)', value: stats.expiringIn7Days || 0, color: 'text-muted-foreground' },
        { label: 'Treinamentos (7 dias)', value: stats.trainingsExpiringIn7Days || 0, color: 'text-muted-foreground' }
      ]
    },
    {
      title: 'Treinamentos',
      value: stats.totalTrainings || 0,
      subtitle: 'Cadastrados',
      icon: GraduationCap,
      color: 'text-foreground',
      bgColor: 'bg-primary/10',
      iconColor: 'text-primary',
      details: [
        { label: 'Realizações hoje', value: stats.trainingDeliveriesToday || 0, color: 'text-primary' },
        { label: 'Esta semana', value: stats.trainingDeliveriesWeek || 0, color: 'text-muted-foreground' },
        { label: 'Este mês', value: stats.trainingDeliveriesMonth || 0, color: 'text-muted-foreground' }
      ]
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card, index) => {
        const Icon = card.icon;

        return (
          <Card key={index} className="border-0 shadow-sm hover:shadow-md transition-all duration-200 bg-card">
            <CardContent className="p-6">
              <div className="space-y-4">
                {/* Header com ícone e badge */}
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-xl ${card.bgColor}`}>
                    <Icon className={`h-6 w-6 ${card.iconColor}`} />
                  </div>
                  {card.badge && (
                    <Badge variant={card.badgeVariant} className="text-xs font-medium">
                      {card.badge}
                    </Badge>
                  )}
                </div>

                {/* Conteúdo principal */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">
                    {card.title}
                  </p>
                  <p className={`text-3xl font-bold tracking-tight ${card.color}`}>
                    {card.value}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {card.subtitle}
                  </p>
                </div>
              </div>

              {/* Detalhes adicionais */}
              {card.details && (
                <div className="mt-6 pt-4 border-t border-border/50">
                  <div className="space-y-3">
                    {card.details.map((detail, detailIndex) => (
                      <div key={detailIndex} className="flex items-center justify-between">
                        <span className="text-xs font-medium text-muted-foreground">
                          {detail.label}
                        </span>
                        <span className={`text-sm font-semibold ${detail.color}`}>
                          {detail.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};

export default OverviewCards;
