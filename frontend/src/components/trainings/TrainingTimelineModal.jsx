import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Clock,
  Loader2,
  AlertTriangle,
  User,
  Calendar,
  BarChart3,
  X
} from 'lucide-react';
import { trainingRenewalService } from '@/services/trainingRenewal.service';
import TrainingTimeline from './TrainingTimeline';

const TrainingTimelineModal = ({ 
  isOpen, 
  onClose, 
  employee,
  trainingType,
  onViewCertificate,
  onDownloadCertificate 
}) => {
  const [loading, setLoading] = useState(false);
  const [timelineData, setTimelineData] = useState(null);
  const [error, setError] = useState(null);

  // Carregar timeline quando modal abre
  useEffect(() => {
    if (isOpen && employee?.id && trainingType?.id) {
      loadTimeline();
    }
  }, [isOpen, employee?.id, trainingType?.id]);

  // Resetar dados quando modal fecha
  useEffect(() => {
    if (!isOpen) {
      setTimelineData(null);
      setError(null);
    }
  }, [isOpen]);

  const loadTimeline = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await trainingRenewalService.getTrainingTimeline(
        employee.id, 
        trainingType.id
      );
      
      if (result.success) {
        setTimelineData(result.data);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Erro ao carregar histórico de treinamentos');
    } finally {
      setLoading(false);
    }
  };

  const getStatsCards = () => {
    if (!timelineData) return null;

    const stats = [
      {
        label: 'Total de Registros',
        value: timelineData.totalTrainings,
        icon: Calendar,
        color: 'text-muted-foreground'
      },
      {
        label: 'Renovações',
        value: timelineData.totalRenewals,
        icon: Clock,
        color: 'text-blue-600'
      },
      {
        label: 'Status Atual',
        value: timelineData.currentTraining ? 'Ativo' : 'Sem treinamento ativo',
        icon: BarChart3,
        color: timelineData.currentTraining ? 'text-primary' : 'text-muted-foreground'
      }
    ];

    return (
      <div className="grid grid-cols-3 gap-4 mb-6">
        {stats.map((stat, index) => {
          const IconComponent = stat.icon;
          return (
            <div key={index} className="text-center p-3 bg-muted/30 rounded-lg">
              <IconComponent className={`h-5 w-5 mx-auto mb-1 ${stat.color}`} />
              <p className="text-sm font-medium">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-blue-600" />
              <span>Histórico de Treinamentos</span>
            </DialogTitle>
            <DialogDescription>
              Visualize o histórico completo de treinamentos e renovações do colaborador
            </DialogDescription>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          {/* Informações do colaborador e treinamento */}
          <div className="bg-muted/30 p-4 rounded-lg mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center space-x-2 mb-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">Colaborador</span>
                </div>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p><strong>Nome:</strong> {employee?.name}</p>
                  <p><strong>Matrícula:</strong> {employee?.matricula}</p>
                  {employee?.sector && <p><strong>Setor:</strong> {employee.sector}</p>}
                  {employee?.function && <p><strong>Função:</strong> {employee.function}</p>}
                </div>
              </div>
              
              <div>
                <div className="flex items-center space-x-2 mb-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">Treinamento</span>
                </div>
                <div className="text-sm text-muted-foreground space-y-1">
                  <p><strong>Tipo:</strong> {trainingType?.name}</p>
                  {trainingType?.category && (
                    <div className="flex items-center space-x-2">
                      <span><strong>Categoria:</strong></span>
                      <Badge variant="outline" className="text-xs">
                        {trainingType.category}
                      </Badge>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Loading */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <span className="ml-3 text-muted-foreground">Carregando histórico...</span>
            </div>
          )}

          {/* Error */}
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Timeline data */}
          {timelineData && !loading && !error && (
            <>
              {/* Estatísticas */}
              {getStatsCards()}

              {/* Treinamento atual em destaque */}
              {timelineData.currentTraining && (
                <div className="mb-6 p-4 bg-primary/5 border border-primary/20 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Badge className="bg-primary/10 text-primary border-primary/20">
                      Treinamento Atual
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                    <div>
                      <span className="text-muted-foreground">Realizado:</span>
                      <span className="ml-2 font-medium">
                        {new Date(timelineData.currentTraining.trainingDate).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Válido até:</span>
                      <span className="ml-2 font-medium text-primary">
                        {new Date(timelineData.currentTraining.expirationDate).toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Instrutor:</span>
                      <span className="ml-2 font-medium">
                        {timelineData.currentTraining.instructorName}
                      </span>
                    </div>
                  </div>
                  
                  {timelineData.currentTraining.daysUntilExpiration !== undefined && (
                    <div className="mt-2 text-sm">
                      {timelineData.currentTraining.daysUntilExpiration > 0 ? (
                        <span className="text-primary">
                          ✓ Válido por mais {timelineData.currentTraining.daysUntilExpiration} dias
                        </span>
                      ) : (
                        <span className="text-destructive">
                          ⚠️ Vencido há {Math.abs(timelineData.currentTraining.daysUntilExpiration)} dias
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Timeline completa */}
              <TrainingTimeline
                timeline={timelineData.timeline}
                employee={timelineData.employee}
                training={timelineData.training}
                currentTraining={timelineData.currentTraining}
                onViewCertificate={onViewCertificate}
                onDownloadCertificate={onDownloadCertificate}
              />
            </>
          )}

          {/* Sem dados */}
          {timelineData && timelineData.timeline.length === 0 && !loading && !error && (
            <div className="text-center py-12">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-medium text-muted-foreground mb-2">
                Nenhum histórico encontrado
              </h3>
              <p className="text-sm text-muted-foreground">
                Este colaborador ainda não possui registros para este tipo de treinamento.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TrainingTimelineModal;
