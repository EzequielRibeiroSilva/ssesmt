import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  ChevronDown, 
  ChevronUp, 
  Plus, 
  Eye, 
  Download,
  Phone,
  Building,
  User,
  Calendar,
  FileText,
  Shield
} from 'lucide-react';
import { trainingUtils } from '@/services/trainingManagement.service';

const EmployeeTrainingCard = ({ 
  employee, 
  onRegisterTraining, 
  onViewCertificate,
  onDownloadCertificate 
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const getStatusColor = (status) => {
    const colors = {
      active: 'bg-primary/10 text-primary border-primary/20',
      expiring_month: 'bg-yellow-50 text-yellow-700 border-yellow-200',
      expiring_soon: 'bg-orange-50 text-orange-700 border-orange-200',
      expired: 'bg-destructive/10 text-destructive border-destructive/20'
    };
    return colors[status] || 'bg-muted text-muted-foreground border-border';
  };

  const getStatusText = (status, daysUntilExpiration) => {
    switch (status) {
      case 'active':
        return `Válido por ${daysUntilExpiration} dias`;
      case 'expiring_month':
        return `Vence em ${daysUntilExpiration} dias`;
      case 'expiring_soon':
        return `Vence em ${daysUntilExpiration} dias`;
      case 'expired':
        return `Vencido há ${Math.abs(daysUntilExpiration)} dias`;
      default:
        return 'Status desconhecido';
    }
  };

  const getOverallStatusColor = (status) => {
    const colors = {
      good: 'bg-primary/10 text-primary',
      attention: 'bg-yellow-50 text-yellow-700',
      urgent: 'bg-orange-50 text-orange-700',
      critical: 'bg-destructive/10 text-destructive'
    };
    return colors[status] || 'bg-muted text-muted-foreground';
  };

  const getOverallStatusText = (status) => {
    const texts = {
      good: 'Em Dia',
      attention: 'Atenção',
      urgent: 'Urgente',
      critical: 'Crítico'
    };
    return texts[status] || 'Desconhecido';
  };

  return (
    <Card className="border-0 shadow-sm hover:shadow-md transition-all duration-200">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg font-semibold text-foreground truncate">
              {employee.name}
            </CardTitle>
            <div className="flex items-center space-x-4 mt-2 text-sm text-muted-foreground">
              <div className="flex items-center space-x-1">
                <User className="h-4 w-4" />
                <span>Mat: {employee.matricula}</span>
              </div>
              {employee.phone && (
                <div className="flex items-center space-x-1">
                  <Phone className="h-4 w-4" />
                  <span>{employee.phone}</span>
                </div>
              )}
            </div>
            <div className="flex items-center space-x-4 mt-1 text-sm text-muted-foreground">
              <span>{employee.setor}</span>
              {employee.funcao && (
                <>
                  <span>•</span>
                  <span>{employee.funcao}</span>
                </>
              )}
              {employee.unit && (
                <>
                  <span>•</span>
                  <div className="flex items-center space-x-1">
                    <Building className="h-4 w-4" />
                    <span>{employee.unit.name}</span>
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2 ml-4">
            <Badge className={`${getOverallStatusColor(employee.overallStatus)} border`}>
              {getOverallStatusText(employee.overallStatus)}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Estatísticas Rápidas */}
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="space-y-1">
            <p className="text-lg font-semibold text-foreground">{employee.stats.total}</p>
            <p className="text-xs text-muted-foreground">Total</p>
          </div>
          <div className="space-y-1">
            <p className="text-lg font-semibold text-primary">{employee.stats.active}</p>
            <p className="text-xs text-muted-foreground">Ativos</p>
          </div>
          <div className="space-y-1">
            <p className="text-lg font-semibold text-orange-600">{employee.stats.expiringSoon}</p>
            <p className="text-xs text-muted-foreground">Próximos</p>
          </div>
          <div className="space-y-1">
            <p className="text-lg font-semibold text-destructive">{employee.stats.expired}</p>
            <p className="text-xs text-muted-foreground">Vencidos</p>
          </div>
        </div>

        {/* Treinamentos Resumidos */}
        {employee.trainings.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-medium text-foreground">
                Treinamentos ({employee.trainings.length})
              </h4>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-muted-foreground hover:text-foreground"
              >
                {isExpanded ? (
                  <>
                    <ChevronUp className="h-4 w-4 mr-1" />
                    Ocultar
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-4 w-4 mr-1" />
                    Ver Todos
                  </>
                )}
              </Button>
            </div>

            {/* Lista de Treinamentos */}
            <div className="space-y-2">
              {(isExpanded ? employee.trainings : employee.trainings.slice(0, 3)).map((training, index) => (
                <div
                  key={index}
                  className={`p-3 rounded-lg border ${getStatusColor(training.status)} transition-colors`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <Shield className="h-4 w-4 flex-shrink-0" />
                        <p className="font-medium text-sm truncate">
                          {training.trainingName}
                        </p>
                      </div>
                      <div className="flex items-center space-x-4 mt-1 text-xs">
                        <div className="flex items-center space-x-1">
                          <Calendar className="h-3 w-3" />
                          <span>{trainingUtils.formatDate(training.trainingDate)}</span>
                        </div>
                        <span>{getStatusText(training.status, training.daysUntilExpiration)}</span>
                      </div>
                      {training.instructorName && (
                        <p className="text-xs text-current/70 mt-1">
                          Instrutor: {training.instructorName}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center space-x-1 ml-2">
                      {training.certificateFile && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onViewCertificate(training)}
                            className="h-8 w-8 p-0 text-current hover:bg-current/10"
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onDownloadCertificate(training)}
                            className="h-8 w-8 p-0 text-current hover:bg-current/10"
                          >
                            <Download className="h-3 w-3" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {!isExpanded && employee.trainings.length > 3 && (
                <p className="text-xs text-muted-foreground text-center py-2">
                  E mais {employee.trainings.length - 3} treinamentos...
                </p>
              )}
            </div>
          </div>
        )}

        {/* Sem Treinamentos */}
        {employee.trainings.length === 0 && (
          <div className="text-center py-6 text-muted-foreground">
            <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Nenhum treinamento registrado</p>
          </div>
        )}

        {/* Botão Registrar Novo */}
        <div className="pt-2 border-t">
          <Button
            onClick={() => onRegisterTraining(employee)}
            className="w-full"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            Registrar Novo Treinamento
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default EmployeeTrainingCard;
