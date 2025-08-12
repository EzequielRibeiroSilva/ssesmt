import React, { useState, useEffect } from 'react';
import { GraduationCap, Users, Building } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useUnit } from '@/context/UnitContext';
import { trainingManagementService } from '@/services/trainingManagement.service';

// Novos componentes
import TrainingDashboard from '@/components/trainings/TrainingDashboard';
import TrainingFilters from '@/components/trainings/TrainingFilters';
import EmployeeTrainingList from '@/components/trainings/EmployeeTrainingList';
import TrainingRegistrationModal from '@/components/trainings/TrainingRegistrationModal';
// import TrainingRenewalModal from '@/components/trainings/TrainingRenewalModal'; // Removido - usar modal de registro
import IframePDFViewer from '@/components/trainings/IframePDFViewer';

const Trainings = () => {
  // Estados principais
  const [employees, setEmployees] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 0,
    totalItems: 0,
    itemsPerPage: 10
  });

  // Estados de filtros
  const [filters, setFilters] = useState({
    search: '',
    status: ''
  });

  // Log removido para evitar spam
  const [hasInteractedWithFilters, setHasInteractedWithFilters] = useState(false);

  // Estado para controlar expansão de detalhes
  const [expandedEmployeeId, setExpandedEmployeeId] = useState(null);

  // Estados de modais
  const [registrationModalOpen, setRegistrationModalOpen] = useState(false);
  const [certificateViewerOpen, setCertificateViewerOpen] = useState(false);
  const [renewingTraining, setRenewingTraining] = useState(null); // Treinamento sendo renovado
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [selectedTraining, setSelectedTraining] = useState(null);
  const [existingTrainingTypes, setExistingTrainingTypes] = useState([]);

  const { toast } = useToast();
  const { selectedUnit } = useUnit();

  // Carregar apenas estatísticas (para o dashboard)
  const loadStats = async () => {
    try {
      const params = {
        page: 1,
        limit: 10 // Usar um limite maior para garantir que as stats sejam calculadas corretamente
      };

      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      const response = await trainingManagementService.getEmployeesTrainingStatus(params);
      setStats(response.stats || {});

    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar estatísticas de treinamentos",
        variant: "destructive",
      });
    }
  };

  // Carregar dados dos colaboradores e treinamentos (quando filtros são aplicados)
  const loadEmployeesTrainingData = async (page = 1) => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: pagination.itemsPerPage,
        ...filters
      };

      // Filtro obrigatório por unidade para performance
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }

      const response = await trainingManagementService.getEmployeesTrainingStatus(params);

      console.log('📊 Resposta da API getEmployeesTrainingStatus:', response);
      console.log('📊 Parâmetros enviados:', params);
      console.log('📊 Dados recebidos:', response.data?.length, 'colaboradores');

      // Log específico para Andrade Nunes
      const andradeEmployee = response.data?.find(emp => emp.name?.toLowerCase().includes('andrade'));
      if (andradeEmployee) {
        console.log('🎯 ANDRADE NUNES ENCONTRADO:', {
          name: andradeEmployee.name,
          overallStatus: andradeEmployee.overallStatus,
          trainings: andradeEmployee.trainings,
          fullObject: andradeEmployee
        });
      }

      // Log específico para investigar histórico de treinamentos
      if (response.data && response.data.length > 0) {
        const firstEmployee = response.data[0];
        console.log('🎓 Investigando histórico do primeiro colaborador:', {
          name: firstEmployee.name,
          matricula: firstEmployee.matricula,
          trainings: firstEmployee.trainings,
          trainingsLength: firstEmployee.trainings?.length || 0
        });
        console.log('📊 Estrutura completa do colaborador:', firstEmployee);
        console.log('🔑 Chaves do objeto colaborador:', Object.keys(firstEmployee));

        // Testar API específica para esse colaborador
        if (firstEmployee.id) {
          console.log('🔍 Testando API específica para colaborador:', firstEmployee.id);
          trainingManagementService.getEmployeeTrainingDeliveries(firstEmployee.id)
            .then(specificResponse => {
              console.log('🎯 Resposta da API específica:', specificResponse);
              if (specificResponse.data && specificResponse.data.length > 0) {
                console.log('📋 Detalhes do primeiro treinamento:', specificResponse.data[0]);
                console.log('📋 Status do treinamento:', specificResponse.data[0].status);
                console.log('📋 Data de expiração:', specificResponse.data[0].expirationDate);
              }
            })
            .catch(error => {
              console.error('❌ Erro na API específica:', error);
            });
        }
      }

      setEmployees(response.data || []);
      setStats(response.stats || {}); // Atualizar stats também
      setPagination(response.pagination || {});

    } catch (error) {
      console.error('Erro ao carregar dados de treinamentos:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados de treinamentos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Carregar tipos de treinamento existentes
  const loadTrainingTypes = async () => {
    try {
      if (!selectedUnit?.id) {
        console.warn('Unidade não selecionada para carregar tipos de treinamento');
        return;
      }
      const response = await trainingManagementService.getTrainingTypes({ unitId: selectedUnit.id });
      setExistingTrainingTypes(response.data || []);
    } catch (error) {
      console.error('Erro ao carregar tipos de treinamento:', error);
    }
  };

  useEffect(() => {
    if (selectedUnit?.id) {
      loadTrainingTypes();
      loadStats(); // Carregar estatísticas automaticamente
    }
  }, [selectedUnit]);

  useEffect(() => {
    // Só carregar dados detalhados quando o usuário tiver interagido com os filtros
    if (selectedUnit?.id && hasInteractedWithFilters) {
      loadEmployeesTrainingData(1);
    }
  }, [filters, hasInteractedWithFilters]);

  // Manipulação de filtros
  const handleFilterChange = (field, value) => {
    setHasInteractedWithFilters(true);
    setFilters(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSearch = (searchTerm) => {
    setHasInteractedWithFilters(true); // Marcar que usuário interagiu
    setFilters(prev => ({
      ...prev,
      search: searchTerm
    }));
  };

  const handleClearFilters = () => {
    setHasInteractedWithFilters(false); // Reset da interação
    setEmployees([]); // Limpar lista de colaboradores
    setExpandedEmployeeId(null); // Fechar detalhes expandidos
    setFilters({
      search: '',
      status: ''
    });
    // Recarregar stats para mostrar totais corretos
    loadStats();
  };

  // Função para controlar expansão de detalhes
  const handleToggleExpand = (employeeId) => {
    setExpandedEmployeeId(expandedEmployeeId === employeeId ? null : employeeId);
  };



  // Manipulação de paginação
  const handlePageChange = (page) => {
    loadEmployeesTrainingData(page);
  };

  // Registrar novo treinamento (ou renovação)
  const handleRegisterTraining = (employee, renewingTrainingData = null) => {
    console.log('🔄 Abrindo modal de registro:', {
      employee: employee?.name,
      isRenewal: !!renewingTrainingData,
      renewingTraining: renewingTrainingData
    });

    setSelectedEmployee(employee);
    setRenewingTraining(renewingTrainingData);
    setRegistrationModalOpen(true);
  };

  const handleSaveTraining = async (data) => {
    try {
      console.log('💾 Salvando treinamento:', {
        isRenewal: data.isRenewal,
        renewsDeliveryId: data.renewsDeliveryId
      });

      // Registrar o novo treinamento (backend já cria vínculos automaticamente)
      const response = await trainingManagementService.registerTraining(data);
      console.log('✅ Treinamento registrado com sucesso:', response.data?.id);

      toast({
        title: "Sucesso",
        description: data.isRenewal ? "Renovação registrada com sucesso" : "Treinamento registrado com sucesso",
      });

      setRegistrationModalOpen(false);
      setSelectedEmployee(null);
      setRenewingTraining(null);
      loadEmployeesTrainingData(pagination.currentPage);

    } catch (error) {
      console.error('❌ Erro ao registrar treinamento:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao registrar treinamento",
        variant: "destructive",
      });
      throw error; // Re-throw para o modal tratar
    }
  };

  // Renovar treinamento (agora usa o modal de registro normal)
  // Função removida - o botão renovar agora chama diretamente onRegisterTraining

  // Visualizar certificado
  const handleViewCertificate = (training) => {
    setSelectedTraining(training);
    setCertificateViewerOpen(true);
  };

  // Download de certificado
  const handleDownloadCertificate = (training) => {
    const downloadUrl = trainingManagementService.getCertificateDownloadUrl(training.id);

    // Criar link temporário para download
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = training.certificateOriginalName || `certificado_${training.id}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast({
      title: "Download iniciado",
      description: "O certificado está sendo baixado",
    });
  };

  // Gerar alertas urgentes para o dashboard
  const getUrgentAlerts = () => {
    const alerts = [];
    employees.forEach(employee => {
      employee.trainings.forEach(training => {
        if (training.status === 'expired' || training.status === 'expiring_soon') {
          alerts.push({
            employeeName: employee.name,
            trainingName: training.trainingName,
            status: training.status,
            daysUntilExpiration: training.daysUntilExpiration
          });
        }
      });
    });
    return alerts.sort((a, b) => a.daysUntilExpiration - b.daysUntilExpiration);
  };

  // Loading state
  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Carregando dados de treinamentos...</p>
          </div>
        </div>
      </div>
    );
  }

  // Verificar se unidade está selecionada
  if (!selectedUnit?.id) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <Building className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Selecione uma unidade para visualizar os treinamentos</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-6">
        <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <GraduationCap className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                  Treinamentos dos Colaboradores
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  {selectedUnit?.name} • {stats.totalEmployees || 0} colaboradores
                </p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-11">
              Controle de compliance e certificações de segurança
            </p>
          </div>


        </div>

        <TrainingDashboard
          stats={stats}
          urgentAlerts={getUrgentAlerts()}
          loading={loading}
        />

        <TrainingFilters
          filters={filters}
          onFilterChange={handleFilterChange}
          onSearch={handleSearch}
          onClearFilters={handleClearFilters}
          stats={stats}
          hasInteractedWithFilters={hasInteractedWithFilters}
        />
      </div>

      {/* Lista de Colaboradores */}
      {employees.length === 0 ? (
        <div className="text-center py-12">
          <div className="p-4 rounded-full bg-primary/10 w-fit mx-auto mb-4">
            <Users className="h-12 w-12 text-primary/60" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {filters.search || filters.status
              ? "Nenhum colaborador encontrado"
              : "Selecione um filtro para começar"}
          </h3>
          <p className="text-sm text-muted-foreground">
            {filters.search || filters.status
              ? "Tente ajustar os filtros de busca"
              : "Use os filtros acima para visualizar os colaboradores"}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Lista Compacta de Colaboradores */}
          <EmployeeTrainingList
            employees={employees}
            expandedEmployeeId={expandedEmployeeId}
            onToggleExpand={handleToggleExpand}
            onRegisterTraining={handleRegisterTraining}
            onViewCertificate={handleViewCertificate}
          />

          {/* Paginação */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Mostrando {((pagination.currentPage - 1) * pagination.itemsPerPage) + 1} a{' '}
                {Math.min(pagination.currentPage * pagination.itemsPerPage, pagination.totalItems)} de{' '}
                {pagination.totalItems} colaboradores
              </p>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.currentPage - 1)}
                  disabled={pagination.currentPage <= 1}
                >
                  Anterior
                </Button>
                {[...Array(pagination.totalPages)].map((_, index) => {
                  const page = index + 1;
                  if (
                    page === 1 ||
                    page === pagination.totalPages ||
                    (page >= pagination.currentPage - 1 && page <= pagination.currentPage + 1)
                  ) {
                    return (
                      <Button
                        key={page}
                        variant={page === pagination.currentPage ? "default" : "outline"}
                        size="sm"
                        onClick={() => handlePageChange(page)}
                      >
                        {page}
                      </Button>
                    );
                  } else if (
                    page === pagination.currentPage - 2 ||
                    page === pagination.currentPage + 2
                  ) {
                    return <span key={page} className="text-muted-foreground">...</span>;
                  }
                  return null;
                })}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.currentPage + 1)}
                  disabled={pagination.currentPage >= pagination.totalPages}
                >
                  Próximo
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modais */}
      <TrainingRegistrationModal
        isOpen={registrationModalOpen}
        onClose={() => {
          setRegistrationModalOpen(false);
          setSelectedEmployee(null);
          setRenewingTraining(null);
        }}
        onSave={handleSaveTraining}
        employee={selectedEmployee}
        existingTrainingTypes={existingTrainingTypes}
        renewingTraining={renewingTraining}
      />

      {/* TrainingRenewalModal removido - botão Renovar agora usa o modal de registro normal */}

      <IframePDFViewer
        isOpen={certificateViewerOpen}
        onClose={() => {
          setCertificateViewerOpen(false);
          setSelectedTraining(null);
        }}
        training={selectedTraining}
        employee={selectedEmployee}
      />
    </div>
  );
};

export default Trainings;
