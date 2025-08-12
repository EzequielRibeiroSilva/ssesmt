import React, { useState, useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { ChevronDown, ChevronUp, Plus, Eye, RotateCcw } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const EmployeeTrainingList = ({
  employees,
  expandedEmployeeId,
  onToggleExpand,
  onRegisterTraining,
  onViewCertificate
}) => {
  // Função para agrupar treinamentos por tipo e criar timeline
  const groupTrainingsByType = (trainings) => {
    const grouped = {};

    trainings.forEach(training => {
      const key = training.TrainingId || training.trainingId;
      if (!grouped[key]) {
        grouped[key] = {
          trainingName: training.trainingName,
          TrainingId: key,
          timeline: []
        };
      }
      grouped[key].timeline.push(training);
    });

    // Ordenar timeline por data (mais recente primeiro)
    Object.values(grouped).forEach(group => {
      group.timeline.sort((a, b) => new Date(b.trainingDate) - new Date(a.trainingDate));

      // Determinar o treinamento "atual" (mais recente ativo ou o mais recente se todos renovados)
      group.current = group.timeline.find(t => t.status === 'ativo') || group.timeline[0];
    });

    return Object.values(grouped);
  };

  // Verificação de segurança
  if (!employees || !Array.isArray(employees)) {
    console.warn('⚠️ Employees não é um array válido:', employees);
    return (
      <div className="p-4 text-center text-gray-500">
        <p>Nenhum colaborador encontrado</p>
      </div>
    );
  }

  // Função para determinar o status geral do colaborador
  const getEmployeeStatus = useMemo(() => (employee) => {
    // Usar o overallStatus calculado pelo backend (que já considera apenas treinamentos ativos)
    const backendStatus = employee.overallStatus;

    // Debug removido para evitar loop infinito

    // Mapear status do backend para formato do frontend
    switch (backendStatus) {
      case 'expired':
        return {
          status: 'vencido',
          label: 'Vencido',
          color: 'bg-red-50 text-red-700 border border-red-200',
          dotColor: 'bg-red-500'
        };
      case 'urgent':
        return {
          status: 'urgente',
          label: 'Urgente',
          color: 'bg-gray-100 text-gray-800 border border-gray-300',
          dotColor: 'bg-gray-600'
        };
      case 'attention':
        return {
          status: 'atencao',
          label: 'Atenção',
          color: 'bg-amber-50 text-amber-700 border border-amber-200',
          dotColor: 'bg-amber-400'
        };
      case 'good':
        return {
          status: 'ativo',
          label: 'Ativo',
          color: 'bg-green-50 text-green-700 border border-green-200',
          dotColor: 'bg-green-500'
        };
      default:
        return {
          status: 'pendente',
          label: 'Pendente',
          color: 'bg-gray-100 text-gray-700 border border-gray-200',
          dotColor: 'bg-gray-400'
        };
    }
  }, []);



  return (
    <div className="space-y-3">
      {employees.map((employee) => {
        const isExpanded = expandedEmployeeId === employee.id;
        const employeeStatus = getEmployeeStatus(employee);

        return (
          <Card key={employee.id} className="overflow-hidden border border-gray-200 shadow-sm hover:shadow-md transition-all duration-200">
            <CardContent className="p-0">
              {/* Linha principal do colaborador */}
              <div className="flex items-center p-4 hover:bg-gray-50/50 transition-all duration-200">
                {/* Nome e Matrícula */}
                <div className="flex items-center flex-1 min-w-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {employee.name}
                    </p>
                    <p className="text-xs text-gray-500 font-medium">
                      Mat: {employee.matricula}
                    </p>
                  </div>
                </div>

                {/* Setor */}
                <div className="hidden md:block w-32 px-3">
                  <p className="text-sm text-gray-600 truncate font-medium">
                    {employee.setor || 'Não informado'}
                  </p>
                </div>

                {/* Status */}
                <div className="w-20 px-2">
                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${employeeStatus.color}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${employeeStatus.dotColor}`}></div>
                    {employeeStatus.label}
                  </div>
                </div>

                {/* Ações */}
                <div className="flex items-center space-x-2 ml-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onToggleExpand(employee.id)}
                    className="h-8 px-3 text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                  >
                    <Eye className="h-4 w-4 mr-1.5" />
                    <span className="hidden sm:inline text-xs font-medium">Detalhes</span>
                    {isExpanded ? (
                      <ChevronUp className="h-3 w-3 ml-1" />
                    ) : (
                      <ChevronDown className="h-3 w-3 ml-1" />
                    )}
                  </Button>

                  <Button
                    size="sm"
                    onClick={() => onRegisterTraining(employee)}
                    className="h-8 px-3 bg-[#1D493C] hover:bg-[#0f2419] text-white shadow-sm"
                  >
                    <Plus className="h-4 w-4 mr-1.5" />
                    <span className="hidden sm:inline text-xs font-medium">Registrar</span>
                  </Button>
                </div>
              </div>

              {/* Detalhes expandidos */}
              {isExpanded && (
                <div className="border-t border-gray-100 bg-gray-50/30 p-5">
                  <div className="space-y-5">
                    {/* Informações do colaborador */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div className="space-y-1">
                        <span className="font-semibold text-gray-700 text-xs uppercase tracking-wide">Função</span>
                        <p className="text-gray-900 font-medium">{employee.function?.name || employee.funcao || 'Não informado'}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="font-semibold text-gray-700 text-xs uppercase tracking-wide">Setor</span>
                        <p className="text-gray-900 font-medium">{employee.setor || 'Não informado'}</p>
                      </div>
                      <div className="space-y-1">
                        <span className="font-semibold text-gray-700 text-xs uppercase tracking-wide">Status</span>
                        <p className="text-gray-900 font-medium">{employee.status || 'Ativo'}</p>
                      </div>
                    </div>

                    {/* Lista de treinamentos */}
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-4 text-sm">Histórico de Treinamentos</h4>
                      {employee.trainings && Array.isArray(employee.trainings) && employee.trainings.length > 0 ? (
                        <div className="space-y-3">
                          {groupTrainingsByType(employee.trainings).map((trainingGroup, groupIndex) => {
                            const currentTraining = trainingGroup.current;
                            if (!currentTraining || typeof currentTraining !== 'object') {
                              console.error('Treinamento atual inválido:', currentTraining, 'no grupo:', groupIndex);
                              return null;
                            }

                            let expirationDate = null;
                            let isValidDate = false;
                            let isExpired = false;
                            let daysUntilExpiration = null;

                            try {
                              if (currentTraining.expirationDate) {
                                expirationDate = new Date(currentTraining.expirationDate);
                                isValidDate = !isNaN(expirationDate.getTime());

                                if (isValidDate) {
                                  const now = new Date();
                                  isExpired = expirationDate < now;
                                  daysUntilExpiration = Math.ceil((expirationDate - now) / (1000 * 60 * 60 * 24));
                                }
                              }
                            } catch (error) {
                              console.error('Erro ao processar data de expiração:', error, currentTraining);
                            }

                            let statusBadge;
                            if (isExpired) {
                              statusBadge = (
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
                                  <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                                  Vencido
                                </div>
                              );
                            } else if (daysUntilExpiration !== null && !isNaN(daysUntilExpiration) && daysUntilExpiration <= 30) {
                              statusBadge = (
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400"></div>
                                  {Math.max(0, Math.floor(daysUntilExpiration))} dias
                                </div>
                              );
                            } else {
                              statusBadge = (
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                                  Ativo
                                </div>
                              );
                            }

                            return (
                              <div
                                key={`training-group-${groupIndex}`}
                                className="bg-white rounded-lg border border-gray-100 hover:border-gray-200 transition-colors"
                              >
                                {/* Treinamento Principal */}
                                <div className="flex items-center justify-between p-4">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                      <p className="font-semibold text-gray-900 text-sm">
                                        {trainingGroup.trainingName || 'Treinamento não especificado'}
                                      </p>
                                      {trainingGroup.timeline.length > 1 && (
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                                          {trainingGroup.timeline.length} registros
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center space-x-4 mt-2 text-xs text-gray-600">
                                      <span className="font-medium">
                                        Realizado: {(() => {
                                          if (!currentTraining.trainingDate) return 'Data não informada';
                                          const date = new Date(currentTraining.trainingDate);
                                          if (isNaN(date.getTime())) return 'Data inválida';
                                          try {
                                            return format(date, 'dd/MM/yyyy', { locale: ptBR });
                                          } catch (error) {
                                            return 'Data inválida';
                                          }
                                        })()}
                                      </span>
                                      {isValidDate && (
                                        <span className={`font-medium ${isExpired ? 'text-red-600' : ''}`}>
                                          Validade: {(() => {
                                            try {
                                              return format(expirationDate, 'dd/MM/yyyy', { locale: ptBR });
                                            } catch (error) {
                                              return 'Data inválida';
                                            }
                                          })()}
                                        </span>
                                      )}
                                    </div>

                                    {/* Código de Confirmação */}
                                    {currentTraining.confirmationCode && (
                                      <div className="mt-2 text-xs text-gray-600">
                                        <span className="font-semibold">Código de Confirmação:</span>{' '}
                                        <span className="text-emerald-600 font-mono">{currentTraining.confirmationCode}</span>
                                      </div>
                                    )}

                                    {currentTraining.instructorName && (
                                      <div className="mt-1 text-xs text-gray-500">
                                        <span className="font-medium">Instrutor:</span> {currentTraining.instructorName}
                                        {currentTraining.instructorEntity && (
                                          <span> • <span className="font-medium">Entidade:</span> {currentTraining.instructorEntity}</span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2 ml-4">
                                    {currentTraining.certificateFile && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => onViewCertificate && onViewCertificate(currentTraining)}
                                        className="text-xs px-2 py-1 h-7"
                                      >
                                        <Eye className="h-3 w-3 mr-1" />
                                        Ver Certificado
                                      </Button>
                                    )}

                                    {/* Botão Renovar - aparece apenas para treinamentos vencidos */}
                                    {isExpired && onRegisterTraining && (
                                      <Button
                                        size="sm"
                                        onClick={() => {
                                          console.log('🔄 Clique no botão Renovar detectado!');
                                          console.log('🔄 Abrindo modal de renovação para:', employee?.name);
                                          console.log('🔄 Treinamento sendo renovado:', {
                                            id: currentTraining.id,
                                            trainingName: currentTraining.trainingName,
                                            trainingDate: currentTraining.trainingDate,
                                            TrainingId: currentTraining.TrainingId,
                                            validityMonths: currentTraining.validityMonths,
                                            fullTraining: currentTraining
                                          });
                                          onRegisterTraining(employee, currentTraining);
                                        }}
                                        className="text-xs px-2 py-1 h-7 bg-slate-600 hover:bg-slate-700 text-white"
                                      >
                                        <RotateCcw className="h-3 w-3 mr-1" />
                                        Renovar
                                      </Button>
                                    )}

                                    {statusBadge}
                                  </div>
                                </div>

                                {/* Timeline de Renovações */}
                                {trainingGroup.timeline.length > 1 && (
                                  <div className="border-t border-gray-100 px-4 py-3 bg-gray-50">
                                    <h5 className="text-xs font-medium text-gray-700 mb-2">
                                      Histórico Completo ({trainingGroup.timeline.length} registros)
                                    </h5>
                                    <div className="space-y-2">
                                      {trainingGroup.timeline.map((training, timelineIndex) => {
                                        const isLatest = timelineIndex === 0; // Mais recente primeiro
                                        const expirationDate = training.expirationDate ?
                                          format(new Date(training.expirationDate), 'dd/MM/yyyy', { locale: ptBR }) : 'N/A';

                                        return (
                                          <div key={training.id} className={`flex items-center justify-between text-xs p-2 rounded ${
                                            isLatest ? 'bg-white border border-emerald-200' : 'bg-gray-50'
                                          }`}>
                                            <div className="flex items-center gap-2 flex-1">
                                              <div className={`w-2 h-2 rounded-full ${
                                                isLatest ? 'bg-emerald-500' : 'bg-slate-400'
                                              }`}></div>
                                              <div className="flex flex-col">
                                                <div className="flex items-center gap-2">
                                                  <span className="text-gray-700 font-medium">
                                                    {format(new Date(training.trainingDate), 'dd/MM/yyyy', { locale: ptBR })}
                                                  </span>
                                                  {isLatest && (
                                                    <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded text-xs font-medium">
                                                      Atual
                                                    </span>
                                                  )}
                                                  {!isLatest && (
                                                    <span className="px-1.5 py-0.5 bg-slate-100 text-slate-700 rounded text-xs">
                                                      Renovado
                                                    </span>
                                                  )}
                                                </div>
                                                <span className="text-gray-500 text-xs">
                                                  Validade: {expirationDate}
                                                </span>
                                                {/* Código de Confirmação no Histórico */}
                                                {training.confirmationCode && (
                                                  <div className="text-xs text-gray-600 mt-1">
                                                    <span className="font-semibold">Código de Confirmação:</span>{' '}
                                                    <span className="text-emerald-600 font-mono">{training.confirmationCode}</span>
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                              {/* Botão Ver Certificado no Histórico */}
                                              {training.certificateFile && onViewCertificate && (
                                                <Button
                                                  size="sm"
                                                  variant="outline"
                                                  onClick={() => onViewCertificate(training)}
                                                  className="text-xs px-2 py-1 h-6"
                                                >
                                                  <Eye className="h-3 w-3 mr-1" />
                                                  Ver Certificado
                                                </Button>
                                              )}
                                              <span className={`font-medium text-xs ${
                                                isLatest ? 'text-emerald-600' : 'text-slate-600'
                                              }`}>
                                                {isLatest ? 'Ativo' : 'Renovado'}
                                              </span>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-center py-8 bg-white rounded-lg border border-gray-100">
                          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Plus className="h-6 w-6 text-gray-400" />
                          </div>
                          <p className="text-sm text-gray-600 mb-3 font-medium">Nenhum treinamento registrado</p>
                          <Button
                            size="sm"
                            onClick={() => onRegisterTraining(employee)}
                            className="bg-[#1D493C] hover:bg-[#0f2419] text-white shadow-sm"
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Registrar Primeiro Treinamento
                          </Button>
                        </div>
                      )}
                    </div>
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

export default EmployeeTrainingList;
