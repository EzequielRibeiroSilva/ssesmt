import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar, 
  Clock, 
  User, 
  FileText, 
  Eye, 
  Download, 
  History,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Link
} from 'lucide-react';
import TrainingStatusBadge from './TrainingStatusBadge';
import { renewalUtils } from '@/services/trainingRenewal.service';

const TrainingWithRenewalCard = ({ 
  training, 
  onViewCertificate,
  onDownloadCertificate,
  onViewTimeline,
  showRenewalChain = true 
}) => {
  const [showRenewalDetails, setShowRenewalDetails] = useState(false);

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('pt-BR');
  };

  const formatDateTime = (date) => {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getRenewalChainInfo = () => {
    if (!training.isRenewal && !training.renewalTraining) {
      return null;
    }

    return {
      isRenewal: training.isRenewal,
      hasRenewal: !!training.renewalTraining,
      originalTraining: training.originalTraining,
      renewalTraining: training.renewalTraining
    };
  };

  const renewalInfo = getRenewalChainInfo();

  return (
    <Card className={`
      transition-all duration-200
      ${training.status === 'renovado' ? 'border-l-4 border-l-blue-500 bg-blue-50/30' : ''}
      ${training.isRenewal ? 'border-l-4 border-l-blue-500' : ''}
    `}>
      <CardContent className="p-4">
        <div className="space-y-4">
          {/* Cabeçalho */}
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h4 className="font-medium text-foreground truncate">
                {training.trainingName || training.training?.name}
              </h4>
              
              {/* Badges de status */}
              <div className="flex items-center space-x-2 mt-2">
                <TrainingStatusBadge 
                  status={training.status} 
                  daysUntilExpiration={training.daysUntilExpiration}
                  size="sm"
                />
                
                {training.isRenewal && (
                  <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                    <RotateCcw className="h-3 w-3 mr-1" />
                    Renovação
                  </Badge>
                )}
                
                {training.status === 'renovado' && training.renewalTraining && (
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                    Renovado
                  </Badge>
                )}
              </div>
            </div>

            {/* Ações */}
            <div className="flex items-center space-x-1 ml-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onViewTimeline?.(training)}
                className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50"
                title="Ver histórico"
              >
                <Timeline className="h-3 w-3" />
              </Button>
              
              {training.certificateFile && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewCertificate?.(training)}
                    className="h-8 w-8 p-0 text-muted-foreground hover:bg-muted/50"
                    title="Visualizar certificado"
                  >
                    <Eye className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDownloadCertificate?.(training)}
                    className="h-8 w-8 p-0 text-muted-foreground hover:bg-muted/50"
                    title="Baixar certificado"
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
              <span className="font-medium">{formatDate(training.trainingDate)}</span>
            </div>
            
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">
                {training.status === 'ativo' ? 'Válido até:' : 'Venceu em:'}
              </span>
              <span className={`font-medium ${
                training.status === 'ativo' ? 'text-primary' : 'text-muted-foreground'
              }`}>
                {formatDate(training.expirationDate)}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Instrutor:</span>
              <span className="font-medium">{training.instructorName}</span>
            </div>

            {training.validityMonths && (
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Validade:</span>
                <span className="font-medium">{training.validityMonths} meses</span>
              </div>
            )}
          </div>

          {/* Entidade do instrutor */}
          {training.instructorEntity && (
            <div className="text-sm">
              <span className="text-muted-foreground">Empresa/Instituição:</span>
              <span className="ml-2 font-medium">{training.instructorEntity}</span>
            </div>
          )}

          {/* Informações de renovação */}
          {renewalInfo && showRenewalChain && (
            <div className="space-y-3">
              {/* Observações da renovação */}
              {training.isRenewal && training.renewalNotes && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <RotateCcw className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-blue-700 mb-1">
                        Observações da Renovação:
                      </p>
                      <p className="text-sm text-blue-600">{training.renewalNotes}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Link para treinamento original/renovação */}
              {(renewalInfo.originalTraining || renewalInfo.renewalTraining) && (
                <div className="border-t pt-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowRenewalDetails(!showRenewalDetails)}
                    className="text-blue-600 hover:bg-blue-50 p-0 h-auto"
                  >
                    <Link className="h-3 w-3 mr-1" />
                    {renewalInfo.isRenewal ? 'Ver treinamento original' : 'Ver renovação'}
                    {showRenewalDetails ? (
                      <ChevronUp className="h-3 w-3 ml-1" />
                    ) : (
                      <ChevronDown className="h-3 w-3 ml-1" />
                    )}
                  </Button>

                  {showRenewalDetails && (
                    <div className="mt-3 p-3 bg-muted/30 border border-border rounded-lg">
                      {renewalInfo.originalTraining && (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            Treinamento Original (Renovado):
                          </p>
                          <div className="text-xs text-muted-foreground space-y-1">
                            <p>Realizado: {formatDate(renewalInfo.originalTraining.trainingDate)}</p>
                            <p>Venceu: {formatDate(renewalInfo.originalTraining.expirationDate)}</p>
                            <p>Status: {renewalUtils.getRenewalStatusText(renewalInfo.originalTraining.status)}</p>
                          </div>
                        </div>
                      )}

                      {renewalInfo.renewalTraining && (
                        <div className="space-y-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            Renovação Atual:
                          </p>
                          <div className="text-xs text-muted-foreground space-y-1">
                            <p>Realizado: {formatDate(renewalInfo.renewalTraining.trainingDate)}</p>
                            <p>Válido até: {formatDate(renewalInfo.renewalTraining.expirationDate)}</p>
                            <p>Status: {renewalUtils.getRenewalStatusText(renewalInfo.renewalTraining.status)}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Observações gerais */}
          {training.notes && (
            <div className="p-3 bg-muted/30 border border-border rounded-lg">
              <div className="flex items-start space-x-2">
                <FileText className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Observações:</p>
                  <p className="text-xs text-muted-foreground">{training.notes}</p>
                </div>
              </div>
            </div>
          )}

          {/* Status de vencimento para treinamento ativo */}
          {training.status === 'ativo' && training.daysUntilExpiration !== undefined && (
            <div className="text-xs">
              {training.daysUntilExpiration > 0 ? (
                <span className="text-primary">
                  ✓ Válido por mais {training.daysUntilExpiration} dias
                </span>
              ) : (
                <span className="text-destructive">
                  ⚠️ Vencido há {Math.abs(training.daysUntilExpiration)} dias
                </span>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default TrainingWithRenewalCard;
