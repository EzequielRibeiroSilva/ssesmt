import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Calendar, 
  Clock, 
  User, 
  FileText, 
  CheckCircle, 
  XCircle, 
  RotateCcw, 
  Ban,
  Download,
  Eye
} from 'lucide-react';
import { renewalUtils } from '@/services/trainingRenewal.service';

const TrainingTimeline = ({ 
  timeline, 
  employee, 
  training, 
  currentTraining,
  onViewCertificate,
  onDownloadCertificate 
}) => {
  
  const getStatusIcon = (status) => {
    const icons = {
      ativo: CheckCircle,
      vencido: XCircle,
      renovado: RotateCcw,
      cancelado: Ban
    };
    return icons[status] || Clock;
  };

  const getStatusColor = (status) => {
    const colors = {
      ativo: 'text-primary',
      vencido: 'text-destructive',
      renovado: 'text-blue-600',
      cancelado: 'text-muted-foreground'
    };
    return colors[status] || 'text-muted-foreground';
  };

  const getTimelineItemClass = (item, index) => {
    const isLast = index === timeline.length - 1;
    const isCurrent = item.statusInfo.isActive;
    
    let classes = 'relative flex items-start space-x-4 pb-6';
    
    if (!isLast) {
      classes += ' border-l-2 border-muted ml-4';
    }
    
    return classes;
  };

  const formatDate = (date) => {
    if (!date) return '-';

    // CORREÇÃO CRÍTICA: Sempre priorizar formato ISO string para evitar problemas de timezone
    if (typeof date === 'string') {
      // Formato ISO (YYYY-MM-DD) - conversão direta sem timezone
      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        const [year, month, day] = date.split('-');
        return `${day}/${month}/${year}`;
      }

      // Formato ISO com horário (YYYY-MM-DDTHH:mm:ss) - extrair apenas a data
      if (/^\d{4}-\d{2}-\d{2}T/.test(date)) {
        const [datePart] = date.split('T');
        const [year, month, day] = datePart.split('-');
        return `${day}/${month}/${year}`;
      }
    }

    // Fallback para Date objects (usar com cuidado devido a timezone)
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return '-';

    // CORREÇÃO: Usar UTC para evitar conversões de timezone
    const year = dateObj.getUTCFullYear();
    const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getUTCDate()).padStart(2, '0');

    return `${day}/${month}/${year}`;
  };

  const formatDateTime = (date) => {
    if (!date) return '-';

    // CORREÇÃO CRÍTICA: Sempre priorizar formato ISO string para evitar problemas de timezone
    if (typeof date === 'string') {
      // Formato ISO com horário (YYYY-MM-DDTHH:mm:ss)
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(date)) {
        const [datePart, timePart] = date.split('T');
        const [year, month, day] = datePart.split('-');
        const [hour, minute] = timePart.split(':');
        return `${day}/${month}/${year} ${hour}:${minute}`;
      }

      // Formato ISO apenas data (YYYY-MM-DD)
      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        const [year, month, day] = date.split('-');
        return `${day}/${month}/${year}`;
      }
    }

    // Fallback para Date objects (usar com cuidado devido a timezone)
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return '-';

    // CORREÇÃO: Usar UTC para evitar conversões de timezone
    const year = dateObj.getUTCFullYear();
    const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getUTCDate()).padStart(2, '0');
    const hour = String(dateObj.getUTCHours()).padStart(2, '0');
    const minute = String(dateObj.getUTCMinutes()).padStart(2, '0');

    return `${day}/${month}/${year} ${hour}:${minute}`;
  };

  if (!timeline || timeline.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <FileText className="h-8 w-8 mx-auto mb-2 text-muted-foreground opacity-50" />
          <p className="text-muted-foreground">Nenhum histórico de treinamentos encontrado</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Calendar className="h-5 w-5 text-blue-600" />
          <span>Histórico de Treinamentos</span>
        </CardTitle>
        <div className="text-sm text-muted-foreground">
          <p><strong>Colaborador:</strong> {employee?.name} ({employee?.matricula})</p>
          <p><strong>Treinamento:</strong> {training?.name}</p>
          <p><strong>Total de registros:</strong> {timeline.length}</p>
        </div>
      </CardHeader>

      <CardContent className="space-y-0">
        <div className="relative">
          {timeline.map((item, index) => {
            const StatusIcon = getStatusIcon(item.statusInfo.status);
            const isLast = index === timeline.length - 1;
            const isCurrent = item.statusInfo.isActive;
            
            return (
              <div key={item.id} className="relative flex items-start space-x-4 pb-6">
                {/* Linha vertical */}
                {!isLast && (
                  <div className="absolute left-4 top-8 w-0.5 h-full bg-border"></div>
                )}
                
                {/* Ícone do status */}
                <div className={`
                  relative z-10 flex items-center justify-center w-8 h-8 rounded-full border-2 
                  ${isCurrent 
                    ? 'bg-primary border-primary text-primary-foreground' 
                    : 'bg-background border-border'
                  }
                `}>
                  <StatusIcon className={`h-4 w-4 ${isCurrent ? 'text-white' : getStatusColor(item.statusInfo.status)}`} />
                </div>

                {/* Conteúdo do item */}
                <div className="flex-1 min-w-0">
                  <div className={`
                    p-4 rounded-lg border 
                    ${isCurrent 
                      ? 'bg-primary/5 border-primary/20' 
                      : 'bg-muted/30 border-border'
                    }
                  `}>
                    {/* Cabeçalho */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Badge className={renewalUtils.getRenewalStatusColor(item.statusInfo.status)}>
                          {item.statusInfo.label}
                        </Badge>
                        {isCurrent && (
                          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                            Atual
                          </Badge>
                        )}
                        {item.isRenewal && (
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                            Renovação
                          </Badge>
                        )}
                      </div>
                      
                      {/* Ações */}
                      <div className="flex items-center space-x-1">
                        {item.certificateFile && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onViewCertificate?.(item)}
                              className="h-8 w-8 p-0"
                            >
                              <Eye className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onDownloadCertificate?.(item)}
                              className="h-8 w-8 p-0"
                            >
                              <Download className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Informações principais */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Realizado:</span>
                        <span className="font-medium">{formatDate(item.trainingDate)}</span>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">
                          {item.statusInfo.status === 'ativo' ? 'Válido até:' : 'Venceu em:'}
                        </span>
                        <span className={`font-medium ${
                          item.statusInfo.status === 'ativo' ? 'text-primary' : 'text-muted-foreground'
                        }`}>
                          {formatDate(item.expirationDate)}
                        </span>
                      </div>

                      <div className="flex items-center space-x-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">Instrutor:</span>
                        <span className="font-medium">{item.instructorName}</span>
                      </div>

                      {item.validityMonths && (
                        <div className="flex items-center space-x-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Validade:</span>
                          <span className="font-medium">{item.validityMonths} meses</span>
                        </div>
                      )}
                    </div>

                    {/* Entidade do instrutor */}
                    {item.instructorEntity && (
                      <div className="mt-2 text-sm">
                        <span className="text-muted-foreground">Empresa/Instituição:</span>
                        <span className="ml-2 font-medium">{item.instructorEntity}</span>
                      </div>
                    )}

                    {/* Observações da renovação */}
                    {item.isRenewal && item.renewalNotes && (
                      <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded">
                        <div className="flex items-start space-x-2">
                          <RotateCcw className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-xs font-medium text-blue-700 mb-1">Observações da Renovação:</p>
                            <p className="text-xs text-blue-600">{item.renewalNotes}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Observações gerais */}
                    {item.notes && (
                      <div className="mt-3 p-2 bg-muted/50 border border-border rounded">
                        <div className="flex items-start space-x-2">
                          <FileText className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-xs font-medium text-muted-foreground mb-1">Observações:</p>
                            <p className="text-xs text-muted-foreground">{item.notes}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Status de vencimento para treinamento ativo */}
                    {item.statusInfo.status === 'ativo' && item.daysUntilExpiration !== undefined && (
                      <div className="mt-3 text-xs">
                        {item.daysUntilExpiration > 0 ? (
                          <span className="text-primary">
                            ✓ Válido por mais {item.daysUntilExpiration} dias
                          </span>
                        ) : (
                          <span className="text-destructive">
                            ⚠️ Vencido há {Math.abs(item.daysUntilExpiration)} dias
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default TrainingTimeline;
