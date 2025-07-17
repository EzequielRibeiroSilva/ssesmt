import React from 'react';
import PropTypes from 'prop-types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Clock, User, HardHat, ExternalLink, GraduationCap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AlertsTable = ({ data }) => {
  const navigate = useNavigate();
  
  // Dados padrão caso não haja dados
  const defaultData = {
    alerts: [],
    totalCritical: 0,
    totalOverdue: 0,
    totalUpcoming: 0
  };

  const stats = data?.data || defaultData;
  const alerts = stats.alerts || [];

  // Função para obter cor do badge baseado na urgência
  const getUrgencyBadge = (daysUntilDue) => {
    if (daysUntilDue < 0) {
      return { variant: 'destructive', label: 'Vencido', color: 'text-red-600' };
    } else if (daysUntilDue <= 3) {
      return { variant: 'destructive', label: 'Crítico', color: 'text-red-600' };
    } else if (daysUntilDue <= 7) {
      return { variant: 'secondary', label: 'Urgente', color: 'text-orange-600' };
    } else {
      return { variant: 'outline', label: 'Atenção', color: 'text-yellow-600' };
    }
  };

  // Função para formatar data
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  // Função para calcular dias até vencimento
  const calculateDaysUntilDue = (dueDate) => {
    if (!dueDate) return null;
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  // Navegar para página de alertas
  const handleViewAllAlerts = () => {
    navigate('/alerts');
  };

  // Navegar para histórico do colaborador
  const handleViewEmployee = (employeeId) => {
    navigate(`/employees-epi-history/${employeeId}`);
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl font-semibold flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-destructive/10">
                <AlertTriangle className="h-6 w-6 text-destructive" />
              </div>
              <span>Alertas Prioritários</span>
            </CardTitle>
            <CardDescription className="text-muted-foreground mt-2">
              EPIs e Treinamentos que requerem atenção imediata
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
        {/* Resumo dos alertas */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="text-center p-4 bg-destructive/5 rounded-xl border border-destructive/10">
            <div className="text-2xl font-bold text-destructive">{stats.totalOverdue || 0}</div>
            <div className="text-sm font-medium text-destructive/80 mt-1">Vencidos</div>
          </div>
          <div className="text-center p-4 bg-primary/5 rounded-xl border border-primary/10">
            <div className="text-2xl font-bold text-primary">{stats.totalCritical || 0}</div>
            <div className="text-sm font-medium text-primary/80 mt-1">Críticos</div>
          </div>
          <div className="text-center p-4 bg-muted/30 rounded-xl border border-muted">
            <div className="text-2xl font-bold text-muted-foreground">{stats.totalUpcoming || 0}</div>
            <div className="text-sm font-medium text-muted-foreground/80 mt-1">Próximos</div>
          </div>
        </div>

        {/* Tabela de alertas */}
        {alerts.length === 0 ? (
          <div className="text-center py-12">
            <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
              <AlertTriangle className="h-12 w-12 text-primary/60" />
            </div>
            <p className="text-lg font-semibold text-foreground">Nenhum alerta crítico no momento</p>
            <p className="text-sm text-muted-foreground mt-2">Parabéns! Todos os EPIs e treinamentos estão em dia.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {alerts.slice(0, 5).map((alert, index) => {
              const daysUntilDue = calculateDaysUntilDue(alert.dueDate);
              const urgencyBadge = getUrgencyBadge(daysUntilDue);
              
              return (
                <div 
                  key={index} 
                  className="border border-border rounded-lg p-3 hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => handleViewEmployee(alert.employeeId)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3 flex-1">
                      {/* Ícone de urgência */}
                      <div className={`p-2 rounded-full ${
                        daysUntilDue < 0 ? 'bg-red-100' : 
                        daysUntilDue <= 3 ? 'bg-red-100' : 
                        daysUntilDue <= 7 ? 'bg-orange-100' : 'bg-yellow-100'
                      }`}>
                        {daysUntilDue < 0 ? (
                          <AlertTriangle className="h-4 w-4 text-red-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-orange-600" />
                        )}
                      </div>

                      {/* Informações do colaborador */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium truncate">
                            {alert.employeeName || 'Nome não informado'}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            ({alert.employeeMatricula || 'N/A'})
                          </span>
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                          {alert.alertType === 'training' ? (
                            <GraduationCap className="h-3 w-3 text-muted-foreground" />
                          ) : (
                            <HardHat className="h-3 w-3 text-muted-foreground" />
                          )}
                          <span className="text-sm text-muted-foreground truncate">
                            {alert.alertType === 'training'
                              ? (alert.trainingName || 'Treinamento não especificado')
                              : (alert.equipmentDescription || 'EPI não especificado')
                            }
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {alert.alertType === 'training'
                              ? (alert.trainingCategory ? `(${alert.trainingCategory})` : '')
                              : `(CA: ${alert.equipmentCA || 'N/A'})`
                            }
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {alert.employeeDepartment || 'Setor não informado'} • 
                          Vencimento: {formatDate(alert.dueDate)}
                        </div>
                      </div>
                    </div>

                    {/* Badge de urgência */}
                    <div className="flex flex-col items-end space-y-1">
                      <Badge variant={urgencyBadge.variant} className="text-xs">
                        {urgencyBadge.label}
                      </Badge>
                      {daysUntilDue !== null && (
                        <span className={`text-xs font-medium ${urgencyBadge.color}`}>
                          {daysUntilDue < 0 
                            ? `${Math.abs(daysUntilDue)} dia${Math.abs(daysUntilDue) > 1 ? 's' : ''} atrasado${Math.abs(daysUntilDue) > 1 ? 's' : ''}`
                            : daysUntilDue === 0 
                            ? 'Vence hoje'
                            : `${daysUntilDue} dia${daysUntilDue > 1 ? 's' : ''}`
                          }
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Mostrar mais alertas se houver */}
            {alerts.length > 5 && (
              <div className="text-center pt-2">
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={handleViewAllAlerts}
                  className="text-muted-foreground"
                >
                  Ver mais {alerts.length - 5} alerta{alerts.length - 5 > 1 ? 's' : ''}
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

AlertsTable.propTypes = {
  data: PropTypes.shape({
    data: PropTypes.shape({
      alerts: PropTypes.array,
      totalCritical: PropTypes.number,
      totalOverdue: PropTypes.number,
      totalUpcoming: PropTypes.number
    })
  })
};

export default AlertsTable;
