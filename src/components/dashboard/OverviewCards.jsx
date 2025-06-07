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
  XCircle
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
    expiringIn30Days: 0
  };

  const stats = data?.data || defaultData;

  const cards = [
    {
      title: 'Colaboradores Ativos',
      value: stats.activeEmployees || 0,
      subtitle: `${stats.totalEmployees || 0} total`,
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      details: [
        { label: 'Ativos', value: stats.activeEmployees || 0, color: 'text-green-600' },
        { label: 'Afastados', value: stats.awayEmployees || 0, color: 'text-yellow-600' },
        { label: 'Desligados', value: stats.terminatedEmployees || 0, color: 'text-gray-600' }
      ]
    },
    {
      title: 'Conformidade de EPIs',
      value: `${stats.complianceRate || 0}%`,
      subtitle: `${stats.totalEpis || 0} EPIs ativos`,
      icon: Shield,
      color: stats.complianceRate >= 90 ? 'text-green-600' : stats.complianceRate >= 70 ? 'text-yellow-600' : 'text-red-600',
      bgColor: stats.complianceRate >= 90 ? 'bg-green-100' : stats.complianceRate >= 70 ? 'bg-yellow-100' : 'bg-red-100',
      badge: stats.complianceRate >= 90 ? 'Excelente' : stats.complianceRate >= 70 ? 'Boa' : 'Crítica',
      badgeVariant: stats.complianceRate >= 90 ? 'default' : stats.complianceRate >= 70 ? 'secondary' : 'destructive'
    },
    {
      title: 'Alertas Críticos',
      value: stats.criticalAlerts || 0,
      subtitle: 'Requerem atenção',
      icon: AlertTriangle,
      color: stats.criticalAlerts > 0 ? 'text-red-600' : 'text-green-600',
      bgColor: stats.criticalAlerts > 0 ? 'bg-red-100' : 'bg-green-100',
      details: [
        { label: 'Vencidos', value: stats.expiredEpis || 0, color: 'text-red-600' },
        { label: 'Vence em 7 dias', value: stats.expiringIn7Days || 0, color: 'text-orange-600' },
        { label: 'Vence em 30 dias', value: stats.expiringIn30Days || 0, color: 'text-yellow-600' }
      ]
    },
    {
      title: 'Entregas Recentes',
      value: stats.deliveriesToday || 0,
      subtitle: 'Hoje',
      icon: TrendingUp,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      details: [
        { label: 'Hoje', value: stats.deliveriesToday || 0, color: 'text-purple-600' },
        { label: 'Esta semana', value: stats.deliveriesWeek || 0, color: 'text-blue-600' },
        { label: 'Este mês', value: stats.deliveriesMonth || 0, color: 'text-gray-600' }
      ]
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, index) => {
        const Icon = card.icon;
        
        return (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <div className={`p-2 rounded-lg ${card.bgColor}`}>
                      <Icon className={`h-5 w-5 ${card.color}`} />
                    </div>
                    {card.badge && (
                      <Badge variant={card.badgeVariant} className="text-xs">
                        {card.badge}
                      </Badge>
                    )}
                  </div>
                  
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground">
                      {card.title}
                    </p>
                    <p className={`text-2xl font-bold ${card.color}`}>
                      {card.value}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {card.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* Detalhes adicionais */}
              {card.details && (
                <div className="mt-4 pt-4 border-t border-border">
                  <div className="grid grid-cols-1 gap-2">
                    {card.details.map((detail, detailIndex) => (
                      <div key={detailIndex} className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {detail.label}
                        </span>
                        <span className={`text-xs font-medium ${detail.color}`}>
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
