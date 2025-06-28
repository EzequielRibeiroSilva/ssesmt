import React, { useState, useEffect } from 'react';
import { Plus, Search, Download, Calendar, User, GraduationCap, ArrowLeft, Filter, CheckCircle, Clock, Copy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { useToast } from '@/hooks/use-toast';
import { useUnit } from '@/context/UnitContext';
import { trainingDeliveryService, trainingUtils } from '@/services/training.service';
import TrainingDeliveryDialog from '@/components/trainings/TrainingDeliveryDialog';

const TrainingDeliveries = () => {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [employeeSearchTerm, setEmployeeSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDelivery, setEditingDelivery] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });

  const { toast } = useToast();
  const { selectedUnit } = useUnit();
  const navigate = useNavigate();

  // Carregar realizações
  const loadDeliveries = async (page = 1) => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: pagination.limit
      };
      
      if (selectedUnit?.id) {
        params.unitId = selectedUnit.id;
      }
      
      if (statusFilter) {
        params.status = statusFilter;
      }

      const response = await trainingDeliveryService.getAll(params);
      setDeliveries(response.data || []);
      setPagination({
        page: response.currentPage || 1,
        limit: response.limit || 10,
        total: response.count || 0,
        totalPages: response.totalPages || 0
      });
    } catch (error) {
      console.error('Erro ao carregar realizações:', error);
      console.error('Detalhes do erro:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        params
      });
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao carregar realizações de treinamento",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDeliveries();
  }, [selectedUnit, statusFilter]);

  // Filtrar realizações localmente
  const filteredDeliveries = deliveries.filter(delivery => {
    const searchLower = searchTerm.toLowerCase();
    const employeeSearchLower = employeeSearchTerm.toLowerCase();

    // Filtro por busca geral
    const matchesGeneralSearch = !searchTerm || (
      delivery.employee?.name?.toLowerCase().includes(searchLower) ||
      delivery.employee?.matricula?.toLowerCase().includes(searchLower) ||
      delivery.training?.name?.toLowerCase().includes(searchLower) ||
      delivery.instructorName?.toLowerCase().includes(searchLower)
    );

    // Filtro específico por funcionário
    const matchesEmployeeSearch = !employeeSearchTerm || (
      delivery.employee?.name?.toLowerCase().includes(employeeSearchLower) ||
      delivery.employee?.matricula?.toLowerCase().includes(employeeSearchLower)
    );

    return matchesGeneralSearch && matchesEmployeeSearch;
  });

  // Criar nova realização
  const handleCreateDelivery = () => {
    setEditingDelivery(null);
    setIsDialogOpen(true);
  };

  // Editar realização
  const handleEditDelivery = (delivery) => {
    setEditingDelivery(delivery);
    setIsDialogOpen(true);
  };

  // Salvar realização
  const handleSaveDelivery = async (data) => {
    try {
      let result;
      if (editingDelivery) {
        result = await trainingDeliveryService.update(editingDelivery.id, data);
        toast({
          title: "Sucesso",
          description: "Realização atualizada com sucesso",
        });
      } else {
        result = await trainingDeliveryService.create(data);
        toast({
          title: "Sucesso",
          description: "Realização registrada com sucesso",
        });
      }

      setIsDialogOpen(false);
      setEditingDelivery(null);
      loadDeliveries(pagination.page);

      // Retornar o resultado para o dialog poder usar o ID
      return result.data || result;
    } catch (error) {
      console.error('Erro ao salvar realização:', error);
      toast({
        title: "Erro",
        description: error.response?.data?.message || "Erro ao salvar realização",
        variant: "destructive",
      });
      throw error; // Re-throw para o dialog poder tratar
    }
  };

  // Download de certificado
  const handleDownloadCertificate = async (delivery) => {
    try {
      const response = await trainingDeliveryService.downloadCertificate(delivery.id);
      
      // Criar URL para download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', delivery.certificateOriginalName || 'certificado.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast({
        title: "Sucesso",
        description: "Certificado baixado com sucesso",
      });
    } catch (error) {
      console.error('Erro ao baixar certificado:', error);
      toast({
        title: "Erro",
        description: "Erro ao baixar certificado",
        variant: "destructive",
      });
    }
  };

  // Formatar data
  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  // Formatar data e hora para confirmações
  const formatDateTime = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('pt-BR');
  };

  // Calcular dias até vencimento
  const getDaysUntilExpiration = (expirationDate) => {
    if (!expirationDate) return null;
    const days = trainingUtils.getDaysUntilExpiration(expirationDate);
    return days;
  };

  // Obter cor do badge baseado nos dias até vencimento
  const getExpirationBadgeVariant = (days) => {
    if (days === null) return 'secondary';
    if (days < 0) return 'destructive';
    if (days <= 7) return 'destructive';
    if (days <= 30) return 'default';
    return 'secondary';
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6 max-w-7xl">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <GraduationCap className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Carregando realizações...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/trainings')}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Realizações de Treinamento</h1>
            <p className="text-muted-foreground">
              Gerencie as realizações e certificações de treinamento
            </p>
          </div>
        </div>
        <Button onClick={handleCreateDelivery} className="w-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Nova Realização
        </Button>
      </div>

      {/* Filtros */}
      <div className="flex flex-col gap-4 mb-6">
        {/* Primeira linha - Busca geral e filtro de status */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Buscar por funcionário, matrícula, treinamento ou instrutor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-input bg-background rounded-md text-sm"
          >
            <option value="">Todos os status</option>
            <option value="ativo">Ativo</option>
            <option value="vencido">Vencido</option>
            <option value="cancelado">Cancelado</option>
          </select>
        </div>

        {/* Segunda linha - Busca específica por funcionário */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder="Buscar especificamente por funcionário (nome ou matrícula)..."
              value={employeeSearchTerm}
              onChange={(e) => setEmployeeSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          {employeeSearchTerm && (
            <Button
              variant="outline"
              onClick={() => setEmployeeSearchTerm('')}
              className="shrink-0"
            >
              Limpar Filtro
            </Button>
          )}
        </div>
      </div>

      {/* Estatísticas */}
      <div className="grid gap-4 md:grid-cols-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <GraduationCap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pagination.total}</div>
            <p className="text-xs text-muted-foreground">realizações</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ativos</CardTitle>
            <Calendar className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {deliveries.filter(d => d.status === 'ativo').length}
            </div>
            <p className="text-xs text-muted-foreground">válidos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vencidos</CardTitle>
            <Calendar className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {deliveries.filter(d => d.status === 'vencido').length}
            </div>
            <p className="text-xs text-muted-foreground">expirados</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Próximos 30 dias</CardTitle>
            <Calendar className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {deliveries.filter(d => {
                const days = getDaysUntilExpiration(d.expirationDate);
                return days !== null && days >= 0 && days <= 30;
              }).length}
            </div>
            <p className="text-xs text-muted-foreground">vencendo</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Realizações */}
      <Card>
        <CardHeader>
          <CardTitle>Realizações de Treinamento</CardTitle>
          <CardDescription>
            Lista de todas as realizações de treinamento registradas
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredDeliveries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <GraduationCap className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Nenhuma realização encontrada</h3>
              <p className="text-muted-foreground text-center mb-4">
                {searchTerm || employeeSearchTerm || statusFilter
                  ? "Tente ajustar os filtros de busca"
                  : "Comece registrando a primeira realização de treinamento"}
              </p>
              {!searchTerm && !employeeSearchTerm && !statusFilter && (
                <Button onClick={handleCreateDelivery}>
                  <Plus className="mr-2 h-4 w-4" />
                  Registrar Primeira Realização
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Funcionário</TableHead>
                    <TableHead>Treinamento</TableHead>
                    <TableHead>Vencimento</TableHead>
                    <TableHead>Confirmação</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDeliveries.map((delivery) => {
                    const daysUntilExpiration = getDaysUntilExpiration(delivery.expirationDate);
                    
                    return (
                      <TableRow key={delivery.id}>
                        {/* Funcionário com Hover Card */}
                        <TableCell>
                          <HoverCard>
                            <HoverCardTrigger asChild>
                              <div className="cursor-pointer">
                                <div className="font-medium">{delivery.employee?.name}</div>
                                <div className="text-sm text-muted-foreground">
                                  {delivery.employee?.matricula}
                                </div>
                              </div>
                            </HoverCardTrigger>
                            <HoverCardContent className="w-80" side="right">
                              <div className="space-y-3">
                                <div>
                                  <h4 className="font-semibold text-foreground">{delivery.employee?.name}</h4>
                                  <p className="text-sm text-muted-foreground">Detalhes da realização</p>
                                </div>
                                <div className="space-y-2 text-sm">
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Matrícula:</span>
                                    <span className="font-mono">{delivery.employee?.matricula}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Data do Treinamento:</span>
                                    <span className="font-mono">{formatDate(delivery.trainingDate)}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Instrutor:</span>
                                    <span>{delivery.instructorName}</span>
                                  </div>
                                  {delivery.instructorEntity && (
                                    <div className="flex justify-between">
                                      <span className="text-muted-foreground">Entidade:</span>
                                      <span>{delivery.instructorEntity}</span>
                                    </div>
                                  )}
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Status:</span>
                                    <Badge variant={trainingUtils.getStatusBadgeVariant(delivery.status)}>
                                      {trainingUtils.formatStatus(delivery.status)}
                                    </Badge>
                                  </div>
                                  {delivery.notes && (
                                    <div className="pt-2 border-t">
                                      <span className="text-muted-foreground text-xs">Observações:</span>
                                      <p className="text-sm mt-1">{delivery.notes}</p>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </HoverCardContent>
                          </HoverCard>
                        </TableCell>

                        {/* Treinamento */}
                        <TableCell>
                          <div>
                            <div className="font-medium">{delivery.training?.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {trainingUtils.formatCategory(delivery.training?.category)}
                            </div>
                          </div>
                        </TableCell>

                        {/* Vencimento */}
                        <TableCell>
                          <div>
                            <div>{formatDate(delivery.expirationDate)}</div>
                            {daysUntilExpiration !== null && (
                              <Badge
                                variant={getExpirationBadgeVariant(daysUntilExpiration)}
                                className="text-xs mt-1"
                              >
                                {daysUntilExpiration < 0
                                  ? `${Math.abs(daysUntilExpiration)} dias vencido`
                                  : `${daysUntilExpiration} dias`
                                }
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <TooltipProvider>
                            {delivery.confirmationToken ? (
                              <div className="space-y-1">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <div className="inline-flex">
                                      <Badge variant="default" className="bg-green-100 text-green-800 hover:bg-green-200 cursor-help">
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Confirmado
                                      </Badge>
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <div className="text-sm">
                                      <p>Participação confirmada digitalmente</p>
                                      {delivery.confirmedAt && (
                                        <p className="text-xs text-muted-foreground mt-1">
                                          Confirmado em: {formatDateTime(delivery.confirmedAt)}
                                        </p>
                                      )}
                                    </div>
                                  </TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <div
                                      className="text-xs text-muted-foreground font-mono cursor-pointer hover:text-foreground flex items-center gap-1"
                                      onClick={() => {
                                        navigator.clipboard.writeText(delivery.confirmationToken);
                                        toast({
                                          title: "Código copiado!",
                                          description: "Código de confirmação copiado para a área de transferência",
                                        });
                                      }}
                                    >
                                      {delivery.confirmationToken.startsWith('CONF-')
                                        ? delivery.confirmationToken // Mostrar código completo se for padrão
                                        : `${delivery.confirmationToken.substring(0, 8)}...` // Truncar se for hash longo
                                      }
                                      <Copy className="w-3 h-3" />
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Clique para copiar o código completo</p>
                                  </TooltipContent>
                                </Tooltip>
                              </div>
                            ) : (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="inline-flex">
                                    <Badge variant="outline" className="text-orange-600 border-orange-200 cursor-help">
                                      <Clock className="w-3 h-3 mr-1" />
                                      Pendente
                                    </Badge>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Aguardando confirmação digital do colaborador</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </TooltipProvider>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {delivery.certificateFile && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleDownloadCertificate(delivery)}
                              >
                                <Download className="h-3 w-3" />
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditDelivery(delivery)}
                            >
                              Editar
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Paginação */}
      {pagination.totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          <Button
            variant="outline"
            onClick={() => loadDeliveries(pagination.page - 1)}
            disabled={pagination.page <= 1}
          >
            Anterior
          </Button>
          <span className="flex items-center px-4">
            Página {pagination.page} de {pagination.totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => loadDeliveries(pagination.page + 1)}
            disabled={pagination.page >= pagination.totalPages}
          >
            Próxima
          </Button>
        </div>
      )}

      {/* Dialog */}
      <TrainingDeliveryDialog
        isOpen={isDialogOpen}
        onClose={() => {
          setIsDialogOpen(false);
          setEditingDelivery(null);
        }}
        onSave={handleSaveDelivery}
        delivery={editingDelivery}
      />
    </div>
  );
};

export default TrainingDeliveries;
