import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getEmployeeById } from "../services/employee.service";
import asoService from "../services/aso.service";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { ArrowLeft, FileText, User, Stethoscope, Plus, Download, Eye, Filter, Search, Calendar, AlertTriangle, CheckCircle, Clock, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import CreateASOModal from "../components/modals/CreateASOModal";
import ViewASOModal from "../components/modals/ViewASOModal";

const EmployeesAso = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();

  // Estados principais
  const [employee, setEmployee] = useState(null);
  const [asos, setAsos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingAsos, setLoadingAsos] = useState(false);

  // Estados de filtros e paginação
  const [searchTerm, setSearchTerm] = useState('');
  const [filterTipo, setFilterTipo] = useState('todos');
  const [filterStatus, setFilterStatus] = useState('todos');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalAsos, setTotalAsos] = useState(0);

  // Estados de modais
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedAso, setSelectedAso] = useState(null);

  // Buscar dados do colaborador
  const fetchEmployeeData = async () => {
    try {
      const employeeData = await getEmployeeById(id);
      setEmployee(employeeData);
      console.log("Dados do colaborador carregados:", employeeData);
    } catch (error) {
      console.error("Erro ao buscar dados do colaborador:", error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados do colaborador",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Buscar ASOs do colaborador
  const fetchAsos = async () => {
    if (!id) return;

    setLoadingAsos(true);
    try {
      const filters = {
        page: currentPage,
        limit: 10,
        ...(filterTipo && filterTipo !== 'todos' && { tipoASO: filterTipo }),
        ...(filterStatus && filterStatus !== 'todos' && { status: filterStatus })
      };

      const response = await asoService.getASOsByEmployee(id, filters);

      if (response.success) {
        setAsos(response.data.asos || []);
        setTotalPages(response.data.pagination?.totalPages || 1);
        setTotalAsos(response.data.pagination?.total || 0);
      }
    } catch (error) {
      console.error("Erro ao buscar ASOs:", error);
      toast({
        title: "Erro",
        description: "Erro ao carregar ASOs do colaborador",
        variant: "destructive",
      });
    } finally {
      setLoadingAsos(false);
    }
  };

  useEffect(() => {
    fetchEmployeeData();
  }, [id, user]);

  useEffect(() => {
    if (employee) {
      fetchAsos();
    }
  }, [employee, currentPage, filterTipo, filterStatus]);

  // Funções auxiliares
  const handleDownloadASO = async (aso) => {
    try {
      console.log('🔍 [EMPLOYEES ASO] Baixando ASO:', aso.identificador);

      const response = await asoService.downloadASO(aso.id);

      if (response.success) {
        // Criar link para download
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', aso.documentoNome || `ASO-${aso.identificador}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);

        toast({
          title: "Sucesso",
          description: "Documento baixado com sucesso!",
        });
      }
    } catch (error) {
      console.error("Erro ao fazer download:", error);
      toast({
        title: "Erro",
        description: "Erro ao fazer download do ASO",
        variant: "destructive",
      });
    }
  };

  const handleViewASO = (aso) => {
    setSelectedAso(aso);
    setShowViewModal(true);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'ativo':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'vencendo':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'vencido':
        return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'cancelado':
        return <XCircle className="h-4 w-4 text-gray-600" />;
      default:
        return <CheckCircle className="h-4 w-4 text-gray-600" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'ativo':
        return 'bg-green-100 text-green-800';
      case 'vencendo':
        return 'bg-yellow-100 text-yellow-800';
      case 'vencido':
        return 'bg-red-100 text-red-800';
      case 'cancelado':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTipoASOLabel = (tipo) => {
    const tipos = asoService.getTiposASO();
    const tipoObj = tipos.find(t => t.value === tipo);
    return tipoObj ? tipoObj.label : tipo;
  };

  const getResultadoColor = (resultado) => {
    switch (resultado) {
      case 'apto':
        return 'bg-green-100 text-green-800';
      case 'inapto':
        return 'bg-red-100 text-red-800';
      case 'apto_com_restricoes':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  // Filtrar ASOs por termo de busca
  const filteredAsos = asos.filter(aso => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      aso.identificador?.toLowerCase().includes(searchLower) ||
      aso.medicoResponsavel?.toLowerCase().includes(searchLower) ||
      aso.clinicaLocal?.toLowerCase().includes(searchLower) ||
      getTipoASOLabel(aso.tipoASO)?.toLowerCase().includes(searchLower)
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Carregando dados do colaborador...</p>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Colaborador não encontrado.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header com informações do colaborador */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Stethoscope className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                ASOs do Colaborador
              </h1>
              <p className="text-sm font-medium text-muted-foreground">
                {employee?.name || 'Colaborador'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Button
              onClick={() => {
                console.log('🔍 [EMPLOYEES ASO] Clicou em Novo Exame');
                setShowCreateModal(true);
              }}
              className="bg-[#1D493C] hover:bg-[#1D493C]/90"
            >
              <Plus className="h-4 w-4 mr-2" />
              Novo Exame
            </Button>
            <Link to={`/employees-epi-history/${id}`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar para Ficha de EPI
              </Button>
            </Link>
          </div>
        </div>

        {employee && (
          <div className="flex items-center space-x-4 ml-11">
            <Badge variant="outline" className="font-medium">
              Mat: {employee.matricula}
            </Badge>
            <Badge variant={employee.status === 'ativo' ? 'default' : 'secondary'} className="font-medium">
              {employee.status === 'ativo' ? 'Ativo' : 'Inativo'}
            </Badge>
            {employee.function && (
              <Badge variant="secondary" className="font-medium">
                {employee.function.name}
              </Badge>
            )}
            {employee.sector && (
              <Badge variant="outline" className="font-medium">
                {employee.sector.name}
              </Badge>
            )}
          </div>
        )}
      </div>



      {/* Filtros e Busca */}
      <Card className="border-0 shadow-sm">
        <CardContent className="pt-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Buscar por identificador, médico, clínica..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={filterTipo} onValueChange={setFilterTipo}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Tipo de ASO" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os tipos</SelectItem>
                  {asoService.getTiposASO().map(tipo => (
                    <SelectItem key={tipo.value} value={tipo.value}>
                      {tipo.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos</SelectItem>
                  {asoService.getStatusASO().map(status => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de ASOs */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5" />
                <span>Atestados de Saúde Ocupacional</span>
              </CardTitle>
              <CardDescription>
                {totalAsos > 0 ? `${totalAsos} ASO${totalAsos > 1 ? 's' : ''} encontrado${totalAsos > 1 ? 's' : ''}` : 'Nenhum ASO encontrado'}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loadingAsos ? (
            <div className="text-center py-8">
              <p>Carregando ASOs...</p>
            </div>
          ) : filteredAsos.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-gray-400 mb-4">
                <Stethoscope className="mx-auto h-12 w-12" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum ASO encontrado</h3>
              <p className="text-gray-500 mb-4">
                {searchTerm || (filterTipo && filterTipo !== 'todos') || (filterStatus && filterStatus !== 'todos')
                  ? 'Nenhum ASO corresponde aos filtros aplicados.'
                  : 'Este colaborador ainda não possui ASOs cadastrados.'
                }
              </p>
              <Button
                onClick={() => {
                  console.log('🔍 [EMPLOYEES ASO] Clicou em Cadastrar Primeiro ASO');
                  setShowCreateModal(true);
                }}
                className="bg-[#1D493C] hover:bg-[#1D493C]/90"
              >
                <Plus className="h-4 w-4 mr-2" />
                Cadastrar Primeiro ASO
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Identificador</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Data Realização</TableHead>
                    <TableHead>Validade</TableHead>
                    <TableHead>Resultado</TableHead>
                    <TableHead>Médico</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-center">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAsos.map((aso) => (
                    <TableRow key={aso.id}>
                      <TableCell className="font-medium">
                        {aso.identificador}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {getTipoASOLabel(aso.tipoASO)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <span>{formatDate(aso.dataRealizacao)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {aso.dataValidade ? formatDate(aso.dataValidade) : '-'}
                      </TableCell>
                      <TableCell>
                        <Badge className={getResultadoColor(aso.resultadoGeral)}>
                          {aso.resultadoGeral === 'apto' ? 'Apto' :
                           aso.resultadoGeral === 'inapto' ? 'Inapto' :
                           'Apto c/ Restrições'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{aso.medicoResponsavel}</div>
                          <div className="text-sm text-gray-500">{aso.crmMedico}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(aso.status)}
                          <Badge className={getStatusColor(aso.status)}>
                            {aso.status === 'ativo' ? 'Ativo' :
                             aso.status === 'vencendo' ? 'Vencendo' :
                             aso.status === 'vencido' ? 'Vencido' : 'Cancelado'}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewASO(aso)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {aso.documentoPath && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDownloadASO(aso)}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Paginação */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    Página {currentPage} de {totalPages}
                  </p>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                    >
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Próxima
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de Criar ASO */}
      <CreateASOModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        employee={employee}
        onSuccess={fetchAsos}
      />

      {/* Modal de Visualizar ASO */}
      <ViewASOModal
        isOpen={showViewModal}
        onClose={() => setShowViewModal(false)}
        aso={selectedAso}
      />
    </div>
  );
};

export default EmployeesAso;
