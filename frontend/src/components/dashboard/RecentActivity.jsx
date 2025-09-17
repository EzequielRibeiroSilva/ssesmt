import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Activity,
  HardHat,
  GraduationCap,
  Stethoscope,
  FileText,
  User,
  Clock,
  ExternalLink
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const RecentActivity = ({ data }) => {
  const navigate = useNavigate();
  
  // Dados padrão caso não haja dados
  const defaultData = {
    activities: [],
    summary: {
      today: 0,
      thisWeek: 0,
      thisMonth: 0
    }
  };

  const stats = data?.data || defaultData;

  // Configuração dos tipos de atividade
  const activityTypes = {
    epi_delivery: {
      label: 'Entrega de EPI',
      icon: HardHat,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200'
    },
    epi_return: {
      label: 'Devolução de EPI',
      icon: HardHat,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200'
    },
    training_completion: {
      label: 'Treinamento Concluído',
      icon: GraduationCap,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200'
    },
    exam_completed: {
      label: 'Exame Realizado',
      icon: Stethoscope,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200'
    },
    program_update: {
      label: 'Programa Atualizado',
      icon: FileText,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200'
    },
    employee_registered: {
      label: 'Colaborador Cadastrado',
      icon: User,
      color: 'text-gray-600',
      bgColor: 'bg-gray-50',
      borderColor: 'border-gray-200'
    }
  };

  // Função para formatar data relativa
  const formatRelativeTime = (dateString) => {
    if (!dateString) return 'Data não informada';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now - date) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Agora mesmo';
    if (diffInMinutes < 60) return `${diffInMinutes}m atrás`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h atrás`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d atrás`;
    
    return date.toLocaleDateString('pt-BR');
  };

  // Navegar para página de atividades
  const handleViewAllActivities = () => {
    navigate('/analytics');
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-semibold flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Activity className="h-5 w-5 text-primary" />
              </div>
              <span>Atividades Recentes</span>
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Últimas movimentações do sistema
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleViewAllActivities}
            className="font-medium"
          >
            <ExternalLink className="h-4 w-4 mr-2" />
            Ver Todas
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {/* Resumo de Atividades */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center p-3 bg-primary/5 rounded-lg border border-primary/10">
            <div className="text-lg font-bold text-primary">{stats.summary?.today || 0}</div>
            <div className="text-xs text-muted-foreground">Hoje</div>
          </div>
          <div className="text-center p-3 bg-muted/30 rounded-lg border border-muted">
            <div className="text-lg font-bold text-muted-foreground">{stats.summary?.thisWeek || 0}</div>
            <div className="text-xs text-muted-foreground">Esta Semana</div>
          </div>
          <div className="text-center p-3 bg-muted/30 rounded-lg border border-muted">
            <div className="text-lg font-bold text-muted-foreground">{stats.summary?.thisMonth || 0}</div>
            <div className="text-xs text-muted-foreground">Este Mês</div>
          </div>
        </div>

        {/* Lista de Atividades */}
        {!stats.activities || stats.activities.length === 0 ? (
          <div className="text-center py-8">
            <div className="p-4 rounded-full bg-muted/30 w-fit mx-auto mb-4">
              <Activity className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-lg font-semibold text-foreground">Nenhuma atividade recente</p>
            <p className="text-sm text-muted-foreground mt-2">
              As atividades aparecerão aqui conforme forem realizadas.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {stats.activities.slice(0, 8).map((activity, index) => {
              const activityConfig = activityTypes[activity.type] || {
                label: 'Atividade',
                icon: Activity,
                color: 'text-muted-foreground',
                bgColor: 'bg-muted/30',
                borderColor: 'border-muted'
              };
              
              const Icon = activityConfig.icon;
              
              return (
                <div 
                  key={index}
                  className={`flex items-center space-x-3 p-3 rounded-lg border ${activityConfig.borderColor} ${activityConfig.bgColor} hover:shadow-sm transition-all`}
                >
                  {/* Ícone da atividade */}
                  <div className="p-2 rounded-lg bg-white/80 flex-shrink-0">
                    <Icon className={`h-4 w-4 ${activityConfig.color}`} />
                  </div>

                  {/* Informações da atividade */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-medium text-foreground text-sm">
                        {activityConfig.label}
                      </span>
                      {activity.priority === 'high' && (
                        <Badge variant="destructive" className="text-xs">
                          Urgente
                        </Badge>
                      )}
                    </div>
                    
                    <div className="text-sm text-muted-foreground mt-1">
                      <div className="flex items-center space-x-1">
                        <User className="h-3 w-3" />
                        <span className="truncate">
                          {activity.employeeName || 'Colaborador não informado'}
                        </span>
                        {activity.employeeMatricula && (
                          <span className="text-xs">({activity.employeeMatricula})</span>
                        )}
                      </div>
                      
                      {activity.description && (
                        <div className="text-xs mt-1 truncate">
                          {activity.description}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Timestamp */}
                  <div className="flex flex-col items-end text-right flex-shrink-0">
                    <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>{formatRelativeTime(activity.createdAt)}</span>
                    </div>
                    {activity.department && (
                      <div className="text-xs text-muted-foreground mt-1">
                        {activity.department}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Mostrar mais atividades se houver */}
            {stats.activities.length > 8 && (
              <div className="text-center pt-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={handleViewAllActivities}
                  className="text-muted-foreground"
                >
                  Ver mais {stats.activities.length - 8} atividade{stats.activities.length - 8 > 1 ? 's' : ''}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Estatísticas por Tipo */}
        {stats.activities && stats.activities.length > 0 && (
          <div className="mt-6 pt-4 border-t border-border">
            <div className="text-sm font-medium text-foreground mb-3">Atividades por Tipo (Hoje):</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(
                stats.activities
                  .filter(a => {
                    const activityDate = new Date(a.createdAt);
                    const today = new Date();
                    return activityDate.toDateString() === today.toDateString();
                  })
                  .reduce((acc, activity) => {
                    const type = activityTypes[activity.type]?.label || 'Outros';
                    acc[type] = (acc[type] || 0) + 1;
                    return acc;
                  }, {})
              ).map(([type, count]) => (
                <div key={type} className="flex justify-between">
                  <span className="text-muted-foreground">{type}:</span>
                  <span className="font-medium">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default RecentActivity;
