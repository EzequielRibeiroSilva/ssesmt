import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useUnit } from "../context/UnitContext";
import { getAllEmployees, createEmployee } from "../services/employee.service";
import { toast } from "sonner";

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

// Custom components
import AddCollaboratorForm from "../components/AddCollaboratorForm";
import SearchBar from "../components/SearchBar";
import Filters from "../components/Filters";

// Icons
import { Plus, Users, Eye, Check } from "lucide-react";

const Employees = () => {
  const { user } = useAuth(); // Recupera o usuário autenticado
  const { selectedUnit, isMultiUnit } = useUnit(); // Recupera a unidade selecionada
  const [isFormOpen, setIsFormOpen] = useState(false); // Controle do formulário
  const [formData, setFormData] = useState({
    name: "",
    matricula: "",
    status: "ativo",
    setor: "",
    funcao: "",
    functionId: null, // Campo para função estruturada
    sectorId: null, // Campo para setor estruturado
    email: "", // Email pessoal do colaborador
    isPcd: false, // Campo para identificar PCD
    admissao: "",
    unitId: "", // Campo para seleção de unidade
  }); // Dados do formulário
  const [collaborators, setCollaborators] = useState([]); // Lista de colaboradores
  const [filteredCollaborators, setFilteredCollaborators] = useState([]); // Lista filtrada
  const [loading, setLoading] = useState(true); // Estado de carregamento
  const navigate = useNavigate(); // Hook para redirecionamento

  // Função para abrir o formulário
  const openForm = () => {
    setIsFormOpen(true);
  };

  // Função para fechar o formulário
  const closeForm = () => {
    setIsFormOpen(false);
    clearForm(); // Limpa o formulário ao fechar
  };

  // Função para limpar o formulário
  const clearForm = () => {
    setFormData({
      name: "",
      matricula: "",
      status: "ativo",
      setor: "",
      funcao: "",
      functionId: null, // Limpar função estruturada
      sectorId: null, // Limpar setor estruturado
      email: "", // Limpar email pessoal
      isPcd: false, // Limpar campo PCD
      admissao: "",
      unitId: "", // Limpar também a unidade selecionada
    });
  };

  // Função para lidar com alterações no formulário
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  // Função para salvar colaborador usando a API
  const saveCollaborator = async (e) => {
    e.preventDefault(); // Previne o comportamento padrão do formulário

    // Validação para garantir que todos os campos obrigatórios estejam preenchidos
    if (
      !formData.name ||
      !formData.matricula ||
      !formData.setor ||
      !formData.admissao
    ) {
      toast.error("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    try {
      // Verifica se o usuário está autenticado
      if (!user?.id) {
        throw new Error("Usuário não autenticado.");
      }

      // Converte o campo `admissao` para uma data válida
      const admissaoDate = new Date(formData.admissao);
      if (isNaN(admissaoDate)) {
        throw new Error("Data de admissão inválida.");
      }

      // Prepara os dados para envio
      const employeeData = {
        name: formData.name,
        matricula: formData.matricula,
        status: formData.status,
        setor: formData.setor,
        funcao: formData.funcao || '', // Manter campo funcao para compatibilidade
        functionId: formData.functionId, // Novo campo para função estruturada
        sectorId: formData.sectorId, // Novo campo para setor estruturado
        email: formData.email, // Email pessoal do colaborador
        isPcd: formData.isPcd || false, // Campo PCD
        admissao: admissaoDate.toISOString(),
        unitId: formData.unitId || selectedUnit?.id || null, // Usar unidade do formulário ou a selecionada
      };

      // Salva usando a API
      const newEmployee = await createEmployee(employeeData);

      // Recarrega a lista completa da API para garantir sincronização
      await fetchCollaborators();

      // Fecha o formulário primeiro
      closeForm();

      // Mostra mensagem de sucesso
      toast.success("Colaborador adicionado com sucesso!");
    } catch (error) {
      console.error("Erro ao salvar colaborador:", error);
      toast.error(`Erro ao salvar colaborador: ${error}`);
    }
  };

  // Função para buscar colaboradores da API
  const fetchCollaborators = async () => {
    try {
      setLoading(true);
      // Usar a unidade selecionada para filtrar colaboradores
      const unitId = selectedUnit?.id || null;
      const collaboratorsList = await getAllEmployees(unitId);

      // Convert date strings to Date objects for display
      const processedList = collaboratorsList.map(collaborator => ({
        ...collaborator,
        admissao: new Date(collaborator.admissao)
      }));

      setCollaborators(processedList);
      setFilteredCollaborators(processedList); // Inicializa com todos os colaboradores
    } catch (error) {
      console.error("Erro ao buscar colaboradores:", error);
    } finally {
      setLoading(false);
    }
  };

  // Busca os colaboradores ao carregar o componente e quando a unidade mudar
  useEffect(() => {
    if (user?.id && selectedUnit) {
      fetchCollaborators();
    } else {
      setLoading(false);
    }
  }, [user, selectedUnit]);

  const handleSearch = (searchTerm) => {
    const lowerCaseTerm = searchTerm.toLowerCase();
    const filtered = collaborators.filter(
      (collaborator) =>
        collaborator.name.toLowerCase().includes(lowerCaseTerm) ||
        collaborator.matricula?.toLowerCase().includes(lowerCaseTerm)
    );
    setFilteredCollaborators(filtered);
  };

  // Função para lidar com o clique em um colaborador
  const handleCollaboratorClick = (id) => {
    navigate(`/employees-epi-history/${id}`); // Redireciona para a página com o ID do colaborador
  };

  // função para filtrar baseado no status
  const handleFilter = (status) => {
    const filtered = collaborators.filter(
      (collaborator) => collaborator.status === status
    );
    setFilteredCollaborators(filtered);
  };

  const handleClearFilters = () => {
    setFilteredCollaborators(collaborators); // Restaura todos os colaboradores
  };

  // Funções de download removidas - agora estão na página employees-epi-history


  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-40" />
        </div>
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Filtros */}
        <Filters
          onFilter={handleFilter}
          onClearFilters={handleClearFilters}
        />

        {/* Header - Mobile Optimized */}
        <div className="space-y-4 lg:space-y-0">
          {/* Title and Unit Info */}
          <div className="flex flex-col space-y-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-muted-foreground" />
                <h1 className="text-xl lg:text-2xl font-semibold tracking-tight">
                  {collaborators.length} Colaboradores
                </h1>
              </div>
              {selectedUnit && (
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <span>
                    {isMultiUnit ? `Unidade: ${selectedUnit.name}` : selectedUnit.name}
                  </span>
                  {selectedUnit.isMainUnit && (
                    <Badge variant="secondary" className="text-xs">
                      Matriz
                    </Badge>
                  )}
                </div>
              )}
            </div>

            {/* Add Button - Mobile Full Width */}
            <Button
              onClick={openForm}
              className="w-full lg:w-auto flex items-center justify-center space-x-2"
            >
              <Plus className="h-4 w-4" />
              <span>Adicionar Colaborador</span>
            </Button>
          </div>

          {/* Search Bar - Mobile Full Width */}
          <div className="w-full">
            <SearchBar
              onSearch={handleSearch}
              placeholder="Pesquise um colaborador"
            />
          </div>
        </div>

        {/* Desktop Table - Hidden on Mobile */}
        <Card className="hidden lg:block">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Colaborador</TableHead>
                  <TableHead>Matrícula</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">PCD</TableHead>
                  {isMultiUnit && <TableHead>Unidade</TableHead>}
                  <TableHead>Setor</TableHead>
                  <TableHead>Função</TableHead>
                  <TableHead>Admissão</TableHead>
                  <TableHead className="w-[100px]">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCollaborators.length > 0 ? (
                  filteredCollaborators.map((colaborador) => (
                    <TableRow
                      key={colaborador.id}
                      className="cursor-pointer"
                      onClick={() => handleCollaboratorClick(colaborador.id)}
                    >
                      <TableCell className="font-medium">
                        {colaborador.name}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {colaborador.matricula}
                      </TableCell>
                      <TableCell className="text-sm max-w-[150px]">
                        {colaborador.email ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="truncate block cursor-help">
                                {colaborador.email}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{colaborador.email}</p>
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <span className="text-gray-400 italic">Não informado</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          colaborador.status === 'ativo' ? 'bg-green-100 text-green-700' :
                          colaborador.status === 'afastado' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {colaborador.status === 'ativo' ? 'Ativo' :
                           colaborador.status === 'afastado' ? 'Afastado' :
                           'Desligado'}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <Check
                          className={`h-4 w-4 ${
                            colaborador.isPcd
                              ? 'text-green-600'
                              : 'text-gray-300'
                          }`}
                        />
                      </TableCell>
                      {isMultiUnit && (
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <span className="text-muted-foreground">🏢</span>
                            <span>{colaborador.unit?.name || 'Sem unidade'}</span>
                            {colaborador.unit?.isMainUnit && (
                              <Badge variant="outline" className="text-xs">
                                Matriz
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                      )}
                      <TableCell>{colaborador.setor}</TableCell>
                      <TableCell>
                        {colaborador.function ? (
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{colaborador.function.name}</span>
                            {colaborador.function.riskLevel && (
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                colaborador.function.riskLevel === 'alto' ? 'bg-red-100 text-red-700' :
                                colaborador.function.riskLevel === 'médio' ? 'bg-yellow-100 text-yellow-700' :
                                'bg-green-100 text-green-700'
                              }`}>
                                {colaborador.function.riskLevel}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-500 italic">
                            {colaborador.funcao || 'Sem função definida'}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {colaborador.admissao instanceof Date
                          ? colaborador.admissao.toLocaleDateString('pt-BR')
                          : new Date(colaborador.admissao).toLocaleDateString('pt-BR')}
                      </TableCell>
                      <TableCell>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCollaboratorClick(colaborador.id);
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Ver histórico de EPIs</p>
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={isMultiUnit ? 10 : 9}
                      className="text-center py-8 text-muted-foreground"
                    >
                      <div className="flex flex-col items-center space-y-2">
                        <Users className="h-8 w-8 text-muted-foreground/50" />
                        <span>Nenhum colaborador encontrado</span>
                        <span className="text-sm">
                          Clique em "Adicionar Colaborador" para começar
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Mobile Cards - Visible only on Mobile */}
        <div className="lg:hidden space-y-3">
          {filteredCollaborators.length > 0 ? (
            filteredCollaborators.map((colaborador) => (
              <Card
                key={colaborador.id}
                className="cursor-pointer hover:shadow-md transition-shadow border-0 shadow-sm"
                onClick={() => handleCollaboratorClick(colaborador.id)}
              >
                <CardContent className="p-4">
                  <div className="space-y-3">
                    {/* Header with Name and Status */}
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-base truncate">
                          {colaborador.name}
                        </h3>
                        <p className="text-sm text-muted-foreground font-mono">
                          Mat: {colaborador.matricula}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 ml-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          colaborador.status === 'ativo' ? 'bg-green-100 text-green-700' :
                          colaborador.status === 'afastado' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {colaborador.status === 'ativo' ? 'Ativo' :
                           colaborador.status === 'afastado' ? 'Afastado' :
                           'Desligado'}
                        </span>
                        {colaborador.isPcd && (
                          <Badge variant="outline" className="text-xs">
                            PCD
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide">Setor</p>
                        <p className="font-medium">{colaborador.setor}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide">Admissão</p>
                        <p className="font-medium font-mono">
                          {colaborador.admissao instanceof Date
                            ? colaborador.admissao.toLocaleDateString('pt-BR')
                            : new Date(colaborador.admissao).toLocaleDateString('pt-BR')}
                        </p>
                      </div>
                    </div>

                    {/* Function */}
                    <div>
                      <p className="text-muted-foreground text-xs uppercase tracking-wide">Função</p>
                      {colaborador.function ? (
                        <div className="flex items-center gap-2 mt-1">
                          <span className="font-medium">{colaborador.function.name}</span>
                          {colaborador.function.riskLevel && (
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              colaborador.function.riskLevel === 'alto' ? 'bg-red-100 text-red-700' :
                              colaborador.function.riskLevel === 'médio' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-green-100 text-green-700'
                            }`}>
                              {colaborador.function.riskLevel}
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className="text-muted-foreground italic mt-1">
                          {colaborador.funcao || 'Sem função definida'}
                        </p>
                      )}
                    </div>

                    {/* Email */}
                    {colaborador.email && (
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide">Email</p>
                        <p className="text-sm truncate">{colaborador.email}</p>
                      </div>
                    )}

                    {/* Unit (if multi-unit) */}
                    {isMultiUnit && (
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide">Unidade</p>
                        <div className="flex items-center space-x-2 mt-1">
                          <span>{colaborador.unit?.name || 'Sem unidade'}</span>
                          {colaborador.unit?.isMainUnit && (
                            <Badge variant="outline" className="text-xs">
                              Matriz
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Action Button */}
                    <div className="pt-2 border-t">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full justify-center"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCollaboratorClick(colaborador.id);
                        }}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        Ver Histórico de EPIs
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card className="border-0 shadow-sm">
              <CardContent className="p-8">
                <div className="flex flex-col items-center space-y-3 text-center">
                  <Users className="h-12 w-12 text-muted-foreground/50" />
                  <div className="space-y-1">
                    <h3 className="font-medium">Nenhum colaborador encontrado</h3>
                    <p className="text-sm text-muted-foreground">
                      Clique em "Adicionar Colaborador" para começar
                    </p>
                  </div>
                  <Button onClick={openForm} className="mt-4">
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar Colaborador
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Formulário Modal */}
        <AddCollaboratorForm
          isOpen={isFormOpen}
          onClose={closeForm}
          onSave={saveCollaborator}
          formData={formData}
          setFormData={setFormData}
          clearForm={clearForm}
        />
      </div>
    </TooltipProvider>
  );
};

export default Employees;
