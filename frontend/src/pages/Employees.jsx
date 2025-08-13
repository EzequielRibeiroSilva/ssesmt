import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useUnit } from "../context/UnitContext";
import { getAllEmployees, createEmployee } from "../services/employee.service";
import { toast } from "sonner";
import secureStorage from "../utils/secureStorage";

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Custom components
import AddCollaboratorForm from "../components/AddCollaboratorForm";
import BulkImportModal from "../components/BulkImportModal";
import SearchBar from "../components/SearchBar";
import Filters from "../components/Filters";

// Icons
import { Plus, Users, Eye, Check, ChevronLeft, ChevronRight, Upload, User, Calendar, Building2 } from "lucide-react";

const Employees = () => {
  const { user } = useAuth(); // Recupera o usuário autenticado
  const { selectedUnit, isMultiUnit } = useUnit(); // Recupera a unidade selecionada
  const [isFormOpen, setIsFormOpen] = useState(false); // Controle do formulário
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false); // Controle do modal de importação
  const [formData, setFormData] = useState({
    name: "",
    matricula: "",
    cpf: "", // Campo CPF do colaborador
    status: "ativo",
    setor: "",
    funcao: "",
    functionId: null, // Campo para função estruturada
    sectorId: null, // Campo para setor estruturado
    phone: "", // WhatsApp do colaborador
    isPcd: false, // Campo para identificar PCD
    admissao: "",
    unitId: "", // Campo para seleção de unidade
  }); // Dados do formulário
  const [collaborators, setCollaborators] = useState([]); // Lista de colaboradores
  const [filteredCollaborators, setFilteredCollaborators] = useState([]); // Lista filtrada
  const [loading, setLoading] = useState(true); // Estado de carregamento
  const [isSubmitting, setIsSubmitting] = useState(false); // Previne múltiplas submissões
  const navigate = useNavigate(); // Hook para redirecionamento

  // Estados para paginação
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Função para abrir o formulário
  const openForm = () => {
    // Preencher automaticamente o unitId com a unidade selecionada
    if (selectedUnit?.id) {
      setFormData(prev => ({
        ...prev,
        unitId: selectedUnit.id
      }));
    }
    setIsFormOpen(true);
  };

  // Função para abrir modal de importação em massa
  const openBulkImport = () => {
    setIsBulkImportOpen(true);
  };

  // Função para lidar com sucesso da importação
  const handleBulkImportSuccess = () => {
    // Recarregar lista de colaboradores
    fetchCollaborators();
    toast.success('Colaboradores importados com sucesso!');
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
      cpf: "", // Limpar CPF
      status: "ativo",
      setor: "",
      funcao: "",
      functionId: null, // Limpar função estruturada
      sectorId: null, // Limpar setor estruturado
      phone: "", // Limpar WhatsApp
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

    // 🚨 PROTEÇÃO CRÍTICA: Previne múltiplas submissões
    if (isSubmitting) {
      console.log('⚠️ Submissão já em andamento, ignorando...');
      return;
    }

    // Verificar se o usuário está autenticado (usando secureStorage)
    const token = secureStorage.getAccessToken();
    if (!token) {
      toast.error("Sessão expirada. Faça login novamente.");
      setIsSubmitting(false);
      return;
    }

    // Validação para garantir que todos os campos obrigatórios estejam preenchidos
    if (
      !formData.name ||
      !formData.matricula ||
      !formData.phone ||
      !formData.admissao
    ) {
      toast.error("Por favor, preencha todos os campos obrigatórios (Nome, Matrícula, WhatsApp e Data de Admissão).");
      return;
    }

    try {
      setIsSubmitting(true); // 🔒 Bloqueia novas submissões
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
        cpf: formData.cpf, // CPF do colaborador - CAMPO CRÍTICO PARA IDENTIFICAÇÃO LEGAL
        status: formData.status,
        setor: formData.setor,
        funcao: formData.funcao || '', // Manter campo funcao para compatibilidade
        functionId: formData.functionId, // Novo campo para função estruturada
        sectorId: formData.sectorId, // Novo campo para setor estruturado
        phone: formData.phone, // WhatsApp do colaborador
        isPcd: formData.isPcd || false, // Campo PCD
        admissao: admissaoDate.toISOString(),
        unitId: formData.unitId || selectedUnit?.id || null, // Usar unidade do formulário ou a selecionada
      };

      // Salva usando a API
      console.log("📤 [EMPLOYEES] === INICIANDO CRIAÇÃO DE COLABORADOR ===");
      console.log("📤 [EMPLOYEES] Enviando dados do colaborador:", employeeData);
      console.log("🔑 [EMPLOYEES] Token presente:", !!token);
      console.log("🔑 [EMPLOYEES] Token (primeiros 20 chars):", token?.substring(0, 20) + "...");
      console.log("🌐 [EMPLOYEES] Chamando createEmployee...");
      console.log("🔍 [EMPLOYEES] Função createEmployee:", createEmployee);

      console.log("📡 [EMPLOYEES] Executando createEmployee...");
      const result = await createEmployee(employeeData);

      console.log("✅ [EMPLOYEES] Resultado recebido:", result);
      console.log("✅ [EMPLOYEES] === CRIAÇÃO CONCLUÍDA ===");

      // Recarrega a lista completa da API para garantir sincronização
      await fetchCollaborators();

      // Fecha o formulário primeiro
      closeForm();

      // Mostra mensagem de sucesso principal
      toast.success("Colaborador adicionado com sucesso!");

      // Mostra mensagem separada para WhatsApp de confirmação
      if (result.whatsappConfirmation) {
        if (result.whatsappConfirmation.sent) {
          toast.success(`WhatsApp de confirmação de ficha EPI enviado para ${result.whatsappConfirmation.whatsappNumber}`);
        } else if (result.whatsappConfirmation.error) {
          toast.error(`Erro no WhatsApp: ${result.whatsappConfirmation.error}`);
        }
      }
    } catch (error) {
      console.error("Erro ao salvar colaborador:", error);

      // Verificar se é erro de autenticação
      if (error.response?.status === 401) {
        toast.error("Erro de autenticação. Verifique se você está logado.");
        console.error("❌ Erro 401 - Token inválido ou expirado");
        return;
      }

      // Verificar se é erro de validação específico
      if (error.response?.status === 400) {
        const errorMessage = error.response?.data?.message || error.message || "Dados de entrada inválidos";
        toast.error("Erro de validação: " + errorMessage);
        console.error("Detalhes do erro 400:", error.response?.data);
        return;
      }

      // Outros erros
      toast.error(`Erro ao salvar colaborador: ${error}`);
    } finally {
      setIsSubmitting(false); // 🔓 Desbloqueia submissões
    }
  };

  // Função para buscar colaboradores da API
  const fetchCollaborators = async () => {
    try {
      setLoading(true);

      // CORREÇÃO CRÍTICA: Limpar estado anterior para evitar dados inconsistentes
      setCollaborators([]);
      setFilteredCollaborators([]);

      // Usar a unidade selecionada para filtrar colaboradores
      const unitId = selectedUnit?.id || null;

      // Log para debug - identificar qual unidade está sendo consultada
      console.log('🔍 Buscando colaboradores para unidade:', {
        unitId,
        unitName: selectedUnit?.name,
        timestamp: new Date().toISOString()
      });

      const collaboratorsList = await getAllEmployees(unitId);

      // Convert date strings to Date objects for display
      const processedList = collaboratorsList.map(collaborator => ({
        ...collaborator,
        admissao: new Date(collaborator.admissao)
      }));

      console.log('✅ Colaboradores carregados:', {
        count: processedList.length,
        names: processedList.map(c => c.name),
        timestamp: new Date().toISOString()
      });

      setCollaborators(processedList);
      setFilteredCollaborators(processedList); // Inicializa com todos os colaboradores
    } catch (error) {
      console.error("❌ Erro ao buscar colaboradores:", error);
      // Em caso de erro, garantir que o estado seja limpo
      setCollaborators([]);
      setFilteredCollaborators([]);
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

  // Função para lidar com o clique em um colaborador
  const handleCollaboratorClick = (id) => {
    navigate(`/employees-epi-history/${id}`); // Redireciona para a página com o ID do colaborador
  };

  const handleClearFilters = () => {
    setFilteredCollaborators(collaborators); // Restaura todos os colaboradores
    setCurrentPage(1); // Reset para primeira página
  };

  // Funções de paginação
  const totalPages = Math.ceil(filteredCollaborators.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentCollaborators = filteredCollaborators.slice(startIndex, endIndex);

  const goToPage = (page) => {
    setCurrentPage(page);
  };

  const goToPreviousPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };

  const goToNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  // Reset página quando filtros mudarem
  const handleSearch = (searchTerm) => {
    const lowerCaseTerm = searchTerm.toLowerCase();
    const filtered = collaborators.filter(
      (collaborator) =>
        collaborator.name.toLowerCase().includes(lowerCaseTerm) ||
        collaborator.matricula?.toLowerCase().includes(lowerCaseTerm)
    );
    setFilteredCollaborators(filtered);
    setCurrentPage(1); // Reset para primeira página
  };

  const handleFilter = (status) => {
    const filtered = collaborators.filter(
      (collaborator) => collaborator.status === status
    );
    setFilteredCollaborators(filtered);
    setCurrentPage(1); // Reset para primeira página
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

        {/* Header - Design Minimalista */}
        <div className="space-y-6">
          {/* Title and Unit Info */}
          <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                    Colaboradores
                  </h1>
                  <p className="text-sm font-medium text-muted-foreground">
                    {collaborators.length} {collaborators.length === 1 ? 'colaborador cadastrado' : 'colaboradores cadastrados'}
                  </p>
                </div>
              </div>
              {selectedUnit && (
                <div className="flex items-center space-x-2 ml-11">
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <span className="font-medium">
                      {isMultiUnit ? `Unidade: ${selectedUnit.name}` : selectedUnit.name}
                    </span>
                    {selectedUnit.isMainUnit && (
                      <Badge variant="secondary" className="text-xs font-medium">
                        Matriz
                      </Badge>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons - Mobile Full Width */}
            <div className="flex flex-col lg:flex-row gap-3 w-full lg:w-auto">
              <Button
                onClick={openBulkImport}
                variant="outline"
                className="w-full lg:w-auto flex items-center justify-center space-x-2 font-medium"
              >
                <Upload className="h-4 w-4" />
                <span>Importação em Massa</span>
              </Button>
              <Button
                onClick={openForm}
                className="w-full lg:w-auto flex items-center justify-center space-x-2 font-medium"
              >
                <Plus className="h-4 w-4" />
                <span>Adicionar Colaborador</span>
              </Button>
            </div>
          </div>

          {/* Search Bar - Mobile Full Width */}
          <div className="w-full max-w-md">
            <SearchBar
              onSearch={handleSearch}
              placeholder="Pesquisar colaborador..."
            />
          </div>
        </div>

        {/* Desktop Table - Hidden on Mobile */}
        <Card className="hidden lg:block border-0 shadow-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/50">
                  <TableHead className="font-semibold text-foreground">Colaborador</TableHead>
                  <TableHead className="font-semibold text-foreground">Matrícula</TableHead>
                  <TableHead className="font-semibold text-foreground">CPF</TableHead>
                  <TableHead className="font-semibold text-foreground">Status</TableHead>
                  <TableHead className="font-semibold text-foreground">Setor</TableHead>
                  <TableHead className="w-[100px] font-semibold text-foreground text-center">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentCollaborators.length > 0 ? (
                  currentCollaborators.map((colaborador) => (
                    <TableRow
                      key={colaborador.id}
                      className="cursor-pointer hover:bg-muted/30 transition-colors"
                      onClick={() => handleCollaboratorClick(colaborador.id)}
                    >
                      <TableCell>
                        <HoverCard>
                          <HoverCardTrigger asChild>
                            <div className="cursor-pointer">
                              <div className="flex items-center space-x-3">
                                <div className="p-2 bg-primary/10 rounded-full">
                                  <User className="h-4 w-4 text-primary" />
                                </div>
                                <div>
                                  <div className="font-semibold text-foreground">{colaborador.name}</div>
                                  {colaborador.isPcd && (
                                    <Badge variant="outline" className="text-xs mt-1">
                                      PCD
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                          </HoverCardTrigger>
                          <HoverCardContent className="w-80" side="right">
                            <div className="space-y-3">
                              <div>
                                <h4 className="font-semibold text-foreground">{colaborador.name}</h4>
                                <p className="text-sm text-muted-foreground">Informações detalhadas</p>
                              </div>
                              <div className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Contato:</span>
                                  <span className="font-medium">{colaborador.phone || 'Não informado'}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Admissão:</span>
                                  <span className="font-mono">
                                    {colaborador.admissao instanceof Date
                                      ? colaborador.admissao.toLocaleDateString('pt-BR')
                                      : new Date(colaborador.admissao).toLocaleDateString('pt-BR')}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span className="text-muted-foreground">Função:</span>
                                  <span className="font-medium">
                                    {colaborador.function?.name || colaborador.funcao || 'Não definida'}
                                  </span>
                                </div>
                                {colaborador.function?.riskLevel && (
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Nível de Risco:</span>
                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                      colaborador.function.riskLevel === 'alto' ? 'bg-destructive/10 text-destructive' :
                                      colaborador.function.riskLevel === 'médio' ? 'bg-muted text-muted-foreground' :
                                      'bg-primary/10 text-primary'
                                    }`}>
                                      {colaborador.function.riskLevel}
                                    </span>
                                  </div>
                                )}
                                {isMultiUnit && colaborador.unit && (
                                  <div className="flex justify-between">
                                    <span className="text-muted-foreground">Unidade:</span>
                                    <div className="flex items-center space-x-1">
                                      <span className="font-medium">{colaborador.unit.name}</span>
                                      {colaborador.unit.isMainUnit && (
                                        <Badge variant="outline" className="text-xs">Matriz</Badge>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </HoverCardContent>
                        </HoverCard>
                      </TableCell>
                      <TableCell className="text-sm font-medium">
                        {colaborador.matricula}
                      </TableCell>
                      <TableCell className="text-sm font-medium">
                        {colaborador.cpf || 'Não informado'}
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          colaborador.status === 'ativo' ? 'default' :
                          colaborador.status === 'afastado' ? 'secondary' :
                          'destructive'
                        } className="font-medium">
                          {colaborador.status === 'ativo' ? 'Ativo' :
                           colaborador.status === 'afastado' ? 'Afastado' :
                           'Desligado'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium text-foreground">{colaborador.setor}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCollaboratorClick(colaborador.id);
                              }}
                              className="font-medium"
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
                      colSpan={6}
                      className="text-center py-12 text-muted-foreground"
                    >
                      <div className="flex flex-col items-center space-y-3">
                        <div className="p-4 rounded-full bg-primary/10 w-fit">
                          <Users className="h-12 w-12 text-primary/60" />
                        </div>
                        <div>
                          <p className="text-lg font-semibold text-foreground">Nenhum colaborador encontrado</p>
                          <p className="text-sm text-muted-foreground mt-1">
                            Clique em "Adicionar Colaborador" para começar
                          </p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Mobile Cards - Visible only on Mobile */}
        <div className="lg:hidden space-y-4">
          {currentCollaborators.length > 0 ? (
            currentCollaborators.map((colaborador) => (
              <Card
                key={colaborador.id}
                className="cursor-pointer hover:shadow-md transition-all duration-200 border-0 shadow-sm"
                onClick={() => handleCollaboratorClick(colaborador.id)}
              >
                <CardContent className="p-5">
                  <div className="space-y-4">
                    {/* Header with Name and Status */}
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-lg truncate text-foreground">
                          {colaborador.name}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          Mat: {colaborador.matricula} | CPF: {colaborador.cpf || 'Não informado'}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2 ml-3">
                        <Badge variant={
                          colaborador.status === 'ativo' ? 'default' :
                          colaborador.status === 'afastado' ? 'secondary' :
                          'destructive'
                        } className="text-xs font-medium">
                          {colaborador.status === 'ativo' ? 'Ativo' :
                           colaborador.status === 'afastado' ? 'Afastado' :
                           'Desligado'}
                        </Badge>
                        {colaborador.isPcd && (
                          <Badge variant="outline" className="text-xs font-medium">
                            PCD
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Details Grid */}
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide">Setor</p>
                        <div className="flex items-center space-x-2 mt-1">
                          <Building2 className="h-3 w-3 text-muted-foreground" />
                          <p className="font-medium">{colaborador.setor}</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs uppercase tracking-wide">Admissão</p>
                        <div className="flex items-center space-x-2 mt-1">
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          <p className="font-medium">
                            {colaborador.admissao instanceof Date
                              ? colaborador.admissao.toLocaleDateString('pt-BR')
                              : new Date(colaborador.admissao).toLocaleDateString('pt-BR')}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Function */}
                    <div>
                      <p className="text-muted-foreground text-xs uppercase tracking-wide font-medium">Função</p>
                      {colaborador.function ? (
                        <div className="flex items-center gap-2 mt-1">
                          <span className="font-semibold text-foreground">{colaborador.function.name}</span>
                          {colaborador.function.riskLevel && (
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              colaborador.function.riskLevel === 'alto' ? 'bg-destructive/10 text-destructive' :
                              colaborador.function.riskLevel === 'médio' ? 'bg-muted text-muted-foreground' :
                              'bg-primary/10 text-primary'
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

        {/* Paginação Melhorada - Estilo Audit */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
            {/* Informações da paginação */}
            <div className="text-sm text-muted-foreground">
              Mostrando {startIndex + 1} a {Math.min(endIndex, filteredCollaborators.length)} de {filteredCollaborators.length} registros
            </div>

            {/* Controles de paginação */}
            <div className="flex items-center gap-2">
              {/* Seletor de itens por página */}
              <div className="flex items-center gap-2 mr-4">
                <span className="text-sm text-muted-foreground">Itens por página:</span>
                <Select
                  value={itemsPerPage.toString()}
                  onValueChange={(value) => {
                    setItemsPerPage(parseInt(value));
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Botões de navegação */}
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={goToPreviousPage}
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </Button>

              {/* Números das páginas */}
              <div className="flex items-center gap-1">
                {(() => {
                  const pages = [];

                  // Lógica para mostrar páginas relevantes
                  let startPage = Math.max(1, currentPage - 2);
                  let endPage = Math.min(totalPages, currentPage + 2);

                  // Ajustar se estivermos no início ou fim
                  if (currentPage <= 3) {
                    endPage = Math.min(5, totalPages);
                  }
                  if (currentPage >= totalPages - 2) {
                    startPage = Math.max(1, totalPages - 4);
                  }

                  // Primeira página
                  if (startPage > 1) {
                    pages.push(
                      <Button
                        key={1}
                        variant={1 === currentPage ? "default" : "outline"}
                        size="sm"
                        onClick={() => goToPage(1)}
                        className="w-10"
                      >
                        1
                      </Button>
                    );
                    if (startPage > 2) {
                      pages.push(<span key="ellipsis1" className="px-2">...</span>);
                    }
                  }

                  // Páginas do meio
                  for (let i = startPage; i <= endPage; i++) {
                    pages.push(
                      <Button
                        key={i}
                        variant={i === currentPage ? "default" : "outline"}
                        size="sm"
                        onClick={() => goToPage(i)}
                        className="w-10"
                      >
                        {i}
                      </Button>
                    );
                  }

                  // Última página
                  if (endPage < totalPages) {
                    if (endPage < totalPages - 1) {
                      pages.push(<span key="ellipsis2" className="px-2">...</span>);
                    }
                    pages.push(
                      <Button
                        key={totalPages}
                        variant={totalPages === currentPage ? "default" : "outline"}
                        size="sm"
                        onClick={() => goToPage(totalPages)}
                        className="w-10"
                      >
                        {totalPages}
                      </Button>
                    );
                  }

                  return pages;
                })()}
              </div>

              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={goToNextPage}
              >
                Próxima
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Formulário Modal */}
        <AddCollaboratorForm
          isOpen={isFormOpen}
          onClose={closeForm}
          onSave={saveCollaborator}
          formData={formData}
          setFormData={setFormData}
          clearForm={clearForm}
          isSubmitting={isSubmitting}
        />

        {/* Modal de Importação em Massa */}
        <BulkImportModal
          isOpen={isBulkImportOpen}
          onClose={() => setIsBulkImportOpen(false)}
          onSuccess={handleBulkImportSuccess}
        />


      </div>
    </TooltipProvider>
  );
};

export default Employees;
