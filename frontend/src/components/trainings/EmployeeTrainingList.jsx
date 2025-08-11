import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import { ChevronDown, ChevronUp, Plus, Eye } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const EmployeeTrainingList = ({
  employees,
  expandedEmployeeId,
  onToggleExpand,
  onRegisterTraining,
  onViewCertificate
}) => {
  // Função para determinar o status geral do colaborador
  const getEmployeeStatus = (employee) => {
    if (!employee.trainings || employee.trainings.length === 0) {
      return {
        status: 'pendente',
        label: 'Pendente',
        color: 'bg-gray-100 text-gray-700 border border-gray-200',
        dotColor: 'bg-gray-400'
      };
    }

    const now = new Date();
    let hasExpired = false;
    let hasExpiringSoon = false;

    employee.trainings.forEach(delivery => {
      if (delivery.expirationDate) {
        const expirationDate = new Date(delivery.expirationDate);
        const daysUntilExpiration = Math.ceil((expirationDate - now) / (1000 * 60 * 60 * 24));

        if (daysUntilExpiration < 0) {
          hasExpired = true;
        } else if (daysUntilExpiration <= 30) {
          hasExpiringSoon = true;
        }
      }
    });

    if (hasExpired) {
      return {
        status: 'vencido',
        label: 'Vencido',
        color: 'bg-red-50 text-red-700 border border-red-200',
        dotColor: 'bg-red-500'
      };
    }
    if (hasExpiringSoon) {
      return {
        status: 'atencao',
        label: 'Atenção',
        color: 'bg-yellow-50 text-yellow-700 border border-yellow-200',
        dotColor: 'bg-yellow-500'
      };
    }
    return {
      status: 'ativo',
      label: 'Ativo',
      color: 'bg-green-50 text-green-700 border border-green-200',
      dotColor: 'bg-green-500'
    };
  };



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
                        <p className="text-gray-900 font-medium">{employee.funcao || 'Não informado'}</p>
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
                      {employee.trainings && employee.trainings.length > 0 ? (
                        <div className="space-y-3">
                          {employee.trainings.map((delivery) => {
                            const expirationDate = delivery.expirationDate ? new Date(delivery.expirationDate) : null;
                            const isExpired = expirationDate && expirationDate < new Date();
                            const daysUntilExpiration = expirationDate ?
                              Math.ceil((expirationDate - new Date()) / (1000 * 60 * 60 * 24)) : null;

                            let statusBadge;
                            if (isExpired) {
                              statusBadge = (
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
                                  <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                                  Vencido
                                </div>
                              );
                            } else if (daysUntilExpiration !== null && daysUntilExpiration <= 30) {
                              statusBadge = (
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-50 text-yellow-700 border border-yellow-200">
                                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-500"></div>
                                  {daysUntilExpiration} dias
                                </div>
                              );
                            } else {
                              statusBadge = (
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-50 text-green-700 border border-green-200">
                                  <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                                  Ativo
                                </div>
                              );
                            }

                            return (
                              <div
                                key={delivery.id}
                                className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-100 hover:border-gray-200 transition-colors"
                              >
                                <div className="flex-1">
                                  <p className="font-semibold text-gray-900 text-sm">
                                    {delivery.trainingName || 'Treinamento não especificado'}
                                  </p>
                                  <div className="flex items-center space-x-4 mt-2 text-xs text-gray-600">
                                    <span className="font-medium">
                                      Realizado: {format(new Date(delivery.trainingDate), 'dd/MM/yyyy', { locale: ptBR })}
                                    </span>
                                    {expirationDate && (
                                      <span className={`font-medium ${isExpired ? 'text-red-600' : ''}`}>
                                        Validade: {format(expirationDate, 'dd/MM/yyyy', { locale: ptBR })}
                                      </span>
                                    )}
                                  </div>
                                  {delivery.instructorName && (
                                    <div className="mt-1 text-xs text-gray-500">
                                      <span className="font-medium">Instrutor:</span> {delivery.instructorName}
                                      {delivery.instructorEntity && (
                                        <span> • <span className="font-medium">Entidade:</span> {delivery.instructorEntity}</span>
                                      )}
                                    </div>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 ml-4">
                                  {delivery.certificateFile && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => onViewCertificate && onViewCertificate(delivery)}
                                      className="text-xs px-2 py-1 h-7"
                                    >
                                      <Eye className="h-3 w-3 mr-1" />
                                      Ver Certificado
                                    </Button>
                                  )}
                                  {statusBadge}
                                </div>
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
