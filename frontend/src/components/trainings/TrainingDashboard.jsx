import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  GraduationCap, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  XCircle,
  Users
} from 'lucide-react';

const TrainingDashboard = ({ stats, urgentAlerts, loading }) => {
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="border-0 shadow-sm">
              <CardContent className="p-6">
                <div className="animate-pulse">
                  <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-8 bg-muted rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Em Dia',
      value: stats?.good || 0,
      icon: CheckCircle,
      color: 'bg-primary/10 text-primary border-primary/20',
      description: 'Colaboradores com treinamentos válidos'
    },
    {
      title: 'Atenção',
      value: stats?.attention || 0,
      icon: Clock,
      color: 'bg-yellow-50 text-yellow-700 border-yellow-200',
      description: 'Treinamentos vencem em 30 dias'
    },
    {
      title: 'Urgente',
      value: stats?.urgent || 0,
      icon: AlertTriangle,
      color: 'bg-orange-50 text-orange-700 border-orange-200',
      description: 'Treinamentos vencem em 7 dias'
    },
    {
      title: 'Vencidos',
      value: stats?.critical || 0,
      icon: XCircle,
      color: 'bg-destructive/10 text-destructive border-destructive/20',
      description: 'Treinamentos já vencidos'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => {
          const IconComponent = stat.icon;
          return (
            <Card key={index} className="border-0 shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">
                      {stat.title}
                    </p>
                    <p className="text-2xl font-bold text-foreground">
                      {stat.value}
                    </p>
                  </div>
                  <div className={`p-3 rounded-lg ${stat.color}`}>
                    <IconComponent className="h-6 w-6" />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {stat.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>



      {/* Alertas Urgentes */}
      {urgentAlerts && urgentAlerts.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg font-semibold text-foreground flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              <span>Alertas Urgentes</span>
              <Badge variant="secondary" className="ml-2">
                {urgentAlerts.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {urgentAlerts.slice(0, 5).map((alert, index) => (
              <Alert key={index} className="border-orange-200 bg-orange-50">
                <AlertTriangle className="h-4 w-4 text-orange-600" />
                <AlertDescription className="text-orange-800">
                  <span className="font-medium">{alert.employeeName}</span>
                  {' - '}
                  <span>{alert.trainingName}</span>
                  {' '}
                  <span className="text-orange-600">
                    {alert.status === 'expired' 
                      ? `venceu há ${Math.abs(alert.daysUntilExpiration)} dias`
                      : `vence em ${alert.daysUntilExpiration} dias`
                    }
                  </span>
                </AlertDescription>
              </Alert>
            ))}
            {urgentAlerts.length > 5 && (
              <p className="text-sm text-muted-foreground text-center pt-2">
                E mais {urgentAlerts.length - 5} alertas...
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TrainingDashboard;
