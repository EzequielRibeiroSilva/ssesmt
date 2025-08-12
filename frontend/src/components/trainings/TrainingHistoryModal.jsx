import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Clock, 
  Calendar, 
  User, 
  FileText, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  RotateCcw
} from 'lucide-react';
import trainingRenewalService from '../../services/trainingRenewal.service';

const TrainingHistoryModal = ({ isOpen, onClose, employee }) => {
  const [historyData, setHistoryData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (isOpen && employee?.id) {
      loadTrainingHistory();
    }
  }, [isOpen, employee?.id]);

  const loadTrainingHistory = async () => {
    try {
      setLoading(true);
      const response = await trainingRenewalService.getEmployeeTrainingHistory(employee.id);
      
      if (response.success) {
        const formattedData = trainingRenewalService.formatHistoryData(response.data);
        setHistoryData(formattedData);
        setStats(trainingRenewalService.calculateHistoryStats(response.data));
      }
    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'ativo':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'vencido':
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'renovado':
        return <RotateCcw className="h-4 w-4 text-blue-600" />;
      case 'cancelado':
        return <XCircle className="h-4 w-4 text-gray-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusBadgeVariant = (status) => {
    switch (status) {
      case 'ativo':
        return 'default';
      case 'vencido':
        return 'destructive';
      case 'renovado':
        return 'secondary';
      case 'cancelado':
        return 'outline';
      default:
        return 'outline';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Histórico de Treinamentos - {employee?.name}
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#1D493C]"></div>
          </div>
        ) : (
          <div className="max-h-[70vh] overflow-y-auto">
            <div className="space-y-6">
              {/* Estatísticas */}
              {stats && (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold text-[#1D493C]">{stats.totalTrainings}</div>
                      <div className="text-sm text-gray-600">Total</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold text-green-600">{stats.activeTrainings}</div>
                      <div className="text-sm text-gray-600">Ativos</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold text-red-600">{stats.expiredTrainings}</div>
                      <div className="text-sm text-gray-600">Vencidos</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold text-blue-600">{stats.renewedTrainings}</div>
                      <div className="text-sm text-gray-600">Renovados</div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="p-4 text-center">
                      <div className="text-2xl font-bold text-[#1D493C]">{stats.renewalRate}%</div>
                      <div className="text-sm text-gray-600">Taxa Renovação</div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Histórico por tipo de treinamento */}
              {historyData.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">Nenhum histórico de treinamentos encontrado</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-6">
                  {historyData.map((trainingGroup) => (
                    <Card key={trainingGroup.trainingId}>
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          <div>
                            <h3 className="text-lg font-semibold">{trainingGroup.trainingName}</h3>
                            <Badge variant="outline" className="mt-1">
                              {trainingGroup.category}
                            </Badge>
                          </div>
                          <div className="text-sm text-gray-600">
                            {trainingGroup.deliveries.length} registro(s)
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {trainingGroup.deliveries.map((delivery, index) => (
                            <div key={delivery.id}>
                              <div className="flex items-start justify-between p-4 bg-gray-50 rounded-lg">
                                <div className="flex-1 space-y-2">
                                  <div className="flex items-center gap-2">
                                    {getStatusIcon(delivery.status)}
                                    <Badge variant={getStatusBadgeVariant(delivery.status)}>
                                      {delivery.statusLabel}
                                    </Badge>
                                    {delivery.isRenewal && (
                                      <Badge variant="secondary">
                                        <RotateCcw className="h-3 w-3 mr-1" />
                                        Renovação
                                      </Badge>
                                    )}
                                  </div>
                                  
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                    <div className="flex items-center gap-2">
                                      <Calendar className="h-4 w-4 text-gray-500" />
                                      <span>Realizado: {delivery.trainingDate}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Clock className="h-4 w-4 text-gray-500" />
                                      <span>Vence: {delivery.expirationDate}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <User className="h-4 w-4 text-gray-500" />
                                      <span>Por: {delivery.registeredBy?.name}</span>
                                    </div>
                                  </div>

                                  {delivery.renewalNotes && (
                                    <div className="mt-2 p-2 bg-blue-50 rounded border-l-4 border-blue-400">
                                      <p className="text-sm text-blue-800">
                                        <strong>Observações da renovação:</strong> {delivery.renewalNotes}
                                      </p>
                                    </div>
                                  )}

                                  {delivery.status === 'ativo' && delivery.daysUntilExpiration <= 30 && (
                                    <div className="mt-2 p-2 bg-yellow-50 rounded border-l-4 border-yellow-400">
                                      <p className="text-sm text-yellow-800">
                                        <AlertTriangle className="h-4 w-4 inline mr-1" />
                                        Vence em {delivery.daysUntilExpiration} dias
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {index < trainingGroup.deliveries.length - 1 && (
                                <hr className="my-2 border-gray-200" />
                              )}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TrainingHistoryModal;
