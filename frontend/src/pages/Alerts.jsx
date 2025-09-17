import { useAuth } from "../context/AuthContext";
import { useUnit } from "../context/UnitContext";
import { useEffect, useState, useCallback } from "react";
import { getPendingAlerts, updateAlertStatus, deleteAlert } from "../services/alert.service";
import { getReplacementPlanning, getTrainingSchedule, getASOSchedule } from "../services/planning.service";


// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Custom components
import SearchBar from "../components/SearchBar";
import PlanningFilters from "../components/PlanningFilters";
import PlanningUnified from "../components/PlanningUnified";
import TrainingFilters from "../components/TrainingFilters";
import TrainingResults from "../components/TrainingResults";
import ASOFilters from "../components/ASOFilters";
import ASOResults from "../components/ASOResults";

// Icons
import { AlertTriangle, CheckCircle, Clock, Users, ChevronLeft, ChevronRight, User } from "lucide-react";



const Alerts = () => {
    const { user, loading: authLoading } = useAuth(); // Obtenha o usuário logado e o estado de carregamento do AuthContext
    const { selectedUnit, isMultiUnit } = useUnit(); // Recupera a unidade selecionada
    const [alerts, setAlerts] = useState([]); // Estado para armazenar os alertas
    const [filteredAlerts, setFilteredAlerts] = useState([]); // Estado para os alertas filtrados
    const [searchQuery, setSearchQuery] = useState(""); // Estado para a busca
    const [loading, setLoading] = useState(true); // Controle de carregamento
    const [selectedAlerts, setSelectedAlerts] = useState([]); // Estado para armazenar os itens selecionados

    // Estados para paginação
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);

    // Estado para controlar a aba ativa
    const [activeTab, setActiveTab] = useState("alertas");

    // Estados para o planejador
    const [planningData, setPlanningData] = useState(null);
    const [planningLoading, setPlanningLoading] = useState(false);
    const [planningFilters, setPlanningFilters] = useState({
        startDate: '',
        endDate: ''
    });

    // Estados dos treinamentos
    const [trainingData, setTrainingData] = useState(null);
    const [trainingLoading, setTrainingLoading] = useState(false);
    const [trainingFilters, setTrainingFilters] = useState({
        startDate: '',
        endDate: ''
    });

    // Estados do ASO
    const [asoData, setASOData] = useState(null);
    const [asoLoading, setASOLoading] = useState(false);
    const [asoFilters, setASOFilters] = useState({
        startDate: '',
        endDate: ''
    });



    const fetchAlerts = useCallback(async () => {
        try {
            if (!user) {
                console.warn("Usuário não encontrado ou não logado.");
                setLoading(false);
                return;
            }

            setLoading(true);

            // Buscar alertas usando a API com filtro de unidade
            const unitId = selectedUnit?.id || null;
            const alertsData = await getPendingAlerts(unitId);

            // Filtrar alertas pendentes (tanto 'pending' quanto 'pendente')
            // Alertas resolvidos são DELETADOS do banco, então só existem pendentes
            const pendingAlerts = alertsData.filter(alert => {
                const status = alert.status?.toLowerCase();
                return status === 'pending' || status === 'pendente';
            });

            console.log(`📊 Total de alertas no banco: ${alertsData.length}`);
            console.log(`📊 Alertas pendentes: ${pendingAlerts.length}`);

            // Log dos status encontrados para debug
            const statusCounts = {};
            alertsData.forEach(alert => {
                const status = alert.status?.toLowerCase() || 'sem_status';
                statusCounts[status] = (statusCounts[status] || 0) + 1;
            });
            console.log("📊 Status dos alertas no banco:", statusCounts);

            // Data atual para calcular urgência
            const today = new Date();

            // Processar dados para exibição com informações completas
            const processedAlerts = pendingAlerts.map(alert => {
                const dueDate = new Date(alert.dueDate);
                const diffTime = dueDate.getTime() - today.getTime();
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                // Determinar status de urgência
                let urgencyStatus = 'normal';
                let urgencyLabel = 'Normal';

                if (diffDays < 0) {
                    urgencyStatus = 'overdue';
                    urgencyLabel = `Vencido há ${Math.abs(diffDays)} dia(s)`;
                } else if (diffDays <= 7) {
                    urgencyStatus = 'urgent';
                    urgencyLabel = diffDays === 0 ? 'Vence hoje' : `Vence em ${diffDays} dia(s)`;
                } else {
                    urgencyLabel = `Vence em ${diffDays} dia(s)`;
                }

                // Mapear dados baseado no tipo de alerta
                let mappedAlert = {
                    ...alert,
                    daysUntilDue: diffDays,
                    urgencyStatus,
                    urgencyLabel,
                };

                // Para alertas de EPI (estrutura original)
                if (alert.type === 'epi' || alert.Employee) {
                    mappedAlert = {
                        ...mappedAlert,
                        employeeName: alert.Employee?.name || "Nome não informado",
                        employeeMatricula: alert.Employee?.matricula || "N/A",
                        employeeRole: alert.Employee?.funcao || "Função não informada",
                        employeeDepartment: alert.Employee?.setor || "Setor não informado",
                        employeeUnit: alert.Employee?.unit?.name || "Unidade não informada",
                        equipmentCA: alert.EquipmentDelivery?.Equipment?.ca || "N/A",
                        equipmentDescription: alert.EquipmentDelivery?.Equipment?.description || "EPI não informado",
                        quantity: alert.EquipmentDelivery?.quantity || 0,
                        deliveryDate: alert.EquipmentDelivery?.deliveryDate || null,
                        nextReplacement: alert.dueDate || null,
                    };
                }
                // Para alertas de ASO (estrutura do ASOAlertService)
                else if (alert.type === 'aso') {
                    mappedAlert = {
                        ...mappedAlert,
                        employeeName: alert.employeeName || "Nome não informado",
                        employeeMatricula: alert.employeeMatricula || "N/A",
                        employeeRole: alert.employeeFuncao || "Função não informada",
                        employeeDepartment: alert.employeeSetor || "Setor não informado",
                        employeeUnit: alert.employeeUnidade || alert.unitName || "Unidade não informada",
                        examType: alert.subType === 'validade' ? 'Renovação de ASO' : 'Exame Periódico',
                        quantity: 1,
                        nextReplacement: alert.dueDate || null,
                    };
                }
                // Para alertas de Treinamento
                else if (alert.type === 'training') {
                    mappedAlert = {
                        ...mappedAlert,
                        employeeName: alert.employeeName || "Nome não informado",
                        employeeMatricula: alert.employeeMatricula || "N/A",
                        employeeRole: alert.employeeFuncao || "Função não informada",
                        employeeDepartment: alert.employeeSetor || "Setor não informado",
                        employeeUnit: alert.employeeUnidade || alert.unitName || "Unidade não informada",
                        trainingType: alert.trainingName || "Treinamento não especificado",
                        quantity: 1,
                        nextReplacement: alert.dueDate || null,
                    };
                }

                return mappedAlert;
            });

            // Ordenar por urgência: vencidos primeiro, depois urgentes, depois normais
            const sortedAlerts = processedAlerts.sort((a, b) => {
                // Prioridade: overdue > urgent > normal
                const urgencyOrder = { 'overdue': 0, 'urgent': 1, 'normal': 2 };
                const urgencyDiff = urgencyOrder[a.urgencyStatus] - urgencyOrder[b.urgencyStatus];

                if (urgencyDiff !== 0) {
                    return urgencyDiff;
                }

                // Se mesmo nível de urgência, ordenar por dias até vencimento (menor primeiro)
                return a.daysUntilDue - b.daysUntilDue;
            });

            console.log("Dados finais para exibição (ordenados por urgência):", sortedAlerts);
            setAlerts(sortedAlerts); // Salva os dados no estado
            setFilteredAlerts(sortedAlerts); // Inicialmente, todos os alertas são exibidos
        } catch (error) {
            console.error("Erro ao buscar alertas:", error);
            setAlerts([]);
            setFilteredAlerts([]);
        } finally {
            setLoading(false); // Finaliza o carregamento
        }
    }, [user, selectedUnit]);




    // Função para marcar os alertas selecionados como resolvidos
    const markAsResolved = async () => {
        if (selectedAlerts.length === 0) {
            console.log("Nenhum alerta selecionado");
            return;
        }

        console.log("=== INÍCIO markAsResolved ===");
        console.log("IDs dos alertas selecionados:", selectedAlerts);

        // 1. Salva os IDs selecionados e mostra detalhes dos colaboradores
        const alertsToResolve = [...selectedAlerts];

        // Mostra detalhes dos colaboradores que serão removidos
        const selectedAlertDetails = alerts.filter(alert => alertsToResolve.includes(alert.id));
        console.log("📋 COLABORADORES QUE SERÃO REMOVIDOS:");
        selectedAlertDetails.forEach(alert => {
            console.log(`- ID: ${alert.id} | Nome: ${alert.employeeName} | Matrícula: ${alert.employeeMatricula} | EPI: ${alert.equipmentDescription}`);
        });

        console.log(`Total de alertas antes: ${alerts.length}`);
        console.log(`Alertas filtrados antes: ${filteredAlerts.length}`);

        // 2. Remove imediatamente os alertas selecionados do estado local
        const newAlerts = alerts.filter(alert => !alertsToResolve.includes(alert.id));
        const newFilteredAlerts = filteredAlerts.filter(alert => !alertsToResolve.includes(alert.id));

        console.log(`Alertas restantes: ${newAlerts.length}`);
        console.log(`Alertas filtrados restantes: ${newFilteredAlerts.length}`);

        // Mostra quais colaboradores restaram
        console.log("📋 COLABORADORES QUE RESTARAM:");
        newFilteredAlerts.forEach(alert => {
            console.log(`- ID: ${alert.id} | Nome: ${alert.employeeName} | Matrícula: ${alert.employeeMatricula}`);
        });

        // 3. Atualiza os estados
        setAlerts(newAlerts);
        setFilteredAlerts(newFilteredAlerts);
        setSelectedAlerts([]);

        console.log("✅ Estados atualizados com sucesso!");

        // 4. DELETA os alertas do banco de dados (pendência resolvida = não deve mais existir)
        for (const alertId of alertsToResolve) {
            try {
                console.log(`🗑️ Tentando deletar alerta ${alertId}...`);
                const result = await deleteAlert(alertId);
                console.log(`✅ Alerta ${alertId} DELETADO com sucesso:`, result);
            } catch (apiError) {
                console.error(`❌ Erro ao deletar alerta ${alertId}:`, apiError);
                console.error("Detalhes do erro:", apiError.response?.data || apiError.message);

                // Se falhar ao deletar, tenta marcar como resolvido como fallback
                try {
                    console.log(`⚠️ Tentando fallback para alerta ${alertId}...`);
                    await updateAlertStatus(alertId, "resolved");
                    console.log(`⚠️ Fallback: Alerta ${alertId} marcado como resolved`);
                } catch (fallbackError) {
                    console.error(`❌ Erro no fallback para alerta ${alertId}:`, fallbackError);
                }
            }
        }

        console.log("=== FIM markAsResolved ===");
    };

    // Lida com a seleção de um alerta
    const toggleSelectAlert = (id) => {
        const alert = alerts.find(a => a.id === id);
        const isCurrentlySelected = selectedAlerts.includes(id);

        if (isCurrentlySelected) {
            console.log(`❌ DESMARCANDO: ${alert?.employeeName} (ID: ${id})`);
        } else {
            console.log(`✅ SELECIONANDO: ${alert?.employeeName} (ID: ${id}) - EPI: ${alert?.equipmentDescription}`);
        }

        setSelectedAlerts((prev) =>
            prev.includes(id) ? prev.filter((alertId) => alertId !== id) : [...prev, id]
        );
    };

    // Função para atualizar os alertas filtrados
    const handleSearch = (query) => {
        console.log("=== handleSearch chamado ===");
        console.log("Query:", query);
        console.log("Alertas disponíveis:", alerts.length);

        setSearchQuery(query);
        if (!query) {
            console.log("Query vazia - mostrando todos os alertas");
            setFilteredAlerts(alerts);
            setCurrentPage(1); // Reset para primeira página
            return;
        }

        const lowerCaseQuery = query.toLowerCase();
        const filtered = alerts.filter(
            (alert) =>
                alert.employeeName?.toLowerCase().includes(lowerCaseQuery) ||
                alert.employeeRole?.toLowerCase().includes(lowerCaseQuery) ||
                alert.employeeDepartment?.toLowerCase().includes(lowerCaseQuery)
        );
        console.log("Alertas filtrados:", filtered.length);
        setFilteredAlerts(filtered);
        setCurrentPage(1); // Reset para primeira página quando buscar
    };

    // Funções de paginação
    const totalPages = Math.ceil(filteredAlerts.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const currentAlerts = filteredAlerts.slice(startIndex, endIndex);

    const goToPage = (page) => {
        setCurrentPage(page);
    };

    const goToPreviousPage = () => {
        setCurrentPage(prev => Math.max(prev - 1, 1));
    };

    const goToNextPage = () => {
        setCurrentPage(prev => Math.min(prev + 1, totalPages));
    };

    // Funções do planejador
    const loadPlanningData = async () => {
        if (!planningFilters.startDate || !planningFilters.endDate) {
            console.log('❌ Filtros incompletos:', planningFilters);
            return;
        }

        try {
            setPlanningLoading(true);

            // Aplicar unidade selecionada automaticamente
            const filtersWithUnit = {
                ...planningFilters,
                unitId: selectedUnit?.id || null
            };

            console.log('🔍 Carregando planejamento com filtros:', filtersWithUnit);
            const response = await getReplacementPlanning(filtersWithUnit);
            console.log('✅ Resposta da API:', response);
            setPlanningData(response.data);
        } catch (error) {
            console.error('❌ Erro ao carregar planejamento:', error);
            setPlanningData(null);
        } finally {
            setPlanningLoading(false);
        }
    };

    const handlePlanningFiltersChange = (newFilters) => {
        setPlanningFilters(newFilters);
    };

    const handleApplyPlanningFilters = () => {
        loadPlanningData();
    };

    const handleResetPlanningFilters = () => {
        setPlanningFilters({
            startDate: '',
            endDate: ''
        });
        setPlanningData(null);
    };

    // Funções dos treinamentos
    const loadTrainingData = async () => {
        if (!trainingFilters.startDate || !trainingFilters.endDate) {
            console.log('❌ Filtros de treinamento incompletos:', trainingFilters);
            return;
        }

        try {
            setTrainingLoading(true);

            // Aplicar unidade selecionada automaticamente
            const filtersWithUnit = {
                ...trainingFilters,
                unitId: selectedUnit?.id || null
            };

            console.log('🔍 Carregando cronograma de treinamentos com filtros:', filtersWithUnit);
            const response = await getTrainingSchedule(filtersWithUnit);
            console.log('✅ Resposta da API de treinamentos:', response);
            setTrainingData(response.data);
        } catch (error) {
            console.error('❌ Erro ao carregar cronograma de treinamentos:', error);

            // Tratamento específico para erro de unidade sem treinamentos
            if (error.response?.data?.message?.includes('Unit is not associated to TrainingDelivery') ||
                error.response?.status === 500) {
                console.log('ℹ️ Nenhum treinamento encontrado para esta unidade no período');
                setTrainingData({
                    summary: {
                        totalTrainings: 0,
                        uniqueEmployees: 0,
                        trainingTypes: 0
                    },
                    byDate: []
                });
            } else {
                setTrainingData(null);
            }
        } finally {
            setTrainingLoading(false);
        }
    };

    const handleTrainingFiltersChange = (newFilters) => {
        setTrainingFilters(newFilters);
    };

    const handleApplyTrainingFilters = () => {
        loadTrainingData();
    };

    const handleResetTrainingFilters = () => {
        setTrainingFilters({
            startDate: '',
            endDate: ''
        });
        setTrainingData(null);
    };

    // Funções do ASO
    const loadASOData = async () => {
        if (!asoFilters.startDate || !asoFilters.endDate) {
            console.log('❌ Filtros de ASO incompletos:', asoFilters);
            return;
        }

        try {
            setASOLoading(true);

            // Aplicar unidade selecionada automaticamente
            const filtersWithUnit = {
                ...asoFilters,
                unitId: selectedUnit?.id || null
            };

            console.log('🔍 Carregando cronograma de ASO com filtros:', filtersWithUnit);
            const response = await getASOSchedule(filtersWithUnit);
            console.log('✅ Resposta da API de ASO:', response);
            setASOData(response.data);
        } catch (error) {
            console.error('❌ Erro ao carregar cronograma de ASO:', error);
            setASOData(null);
        } finally {
            setASOLoading(false);
        }
    };

    const handleASOFiltersChange = (newFilters) => {
        setASOFilters(newFilters);
    };

    const handleApplyASOFilters = () => {
        loadASOData();
    };

    const handleResetASOFilters = () => {
        setASOFilters({
            startDate: '',
            endDate: ''
        });
        setASOData(null);
    };



    useEffect(() => {
        if (!authLoading) {
            if (selectedUnit) {
                fetchAlerts();
            } else {
                // Se não há unidade selecionada, parar o loading
                setLoading(false);
                setAlerts([]);
                setFilteredAlerts([]);
            }
        }
    }, [authLoading, selectedUnit, fetchAlerts]);



    // Sincronizar filteredAlerts com alerts quando não há busca
    useEffect(() => {
        console.log("=== Estado alerts mudou ===");
        console.log("Novos alerts:", alerts.length);
        console.log("SearchQuery atual:", searchQuery);

        // Se não há busca ativa, sincroniza filteredAlerts com alerts
        if (!searchQuery || searchQuery.trim() === '') {
            console.log("Sincronizando filteredAlerts com alerts (sem busca)");
            setFilteredAlerts(alerts);
        } else {
            console.log("Há busca ativa, não sincronizando automaticamente");
        }
    }, [alerts, searchQuery]);

    useEffect(() => {
        console.log("=== Estado filteredAlerts mudou ===");
        console.log("Novos filteredAlerts:", filteredAlerts.length);
    }, [filteredAlerts]);

    if (authLoading || loading) {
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
        <div className="space-y-8">
            {/* Header - Design Minimalista */}
            <div className="space-y-4">
                {/* Title and Unit Info */}
                <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-2">
                        <div>
                            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
                                Alertas & Planejamento
                            </h1>
                            <p className="text-sm font-medium text-muted-foreground">
                                {activeTab === "alertas"
                                    ? `${alerts.length} ${alerts.length === 1 ? 'pendência encontrada' : 'pendências encontradas'}`
                                    : activeTab === "epi"
                                    ? "Planejamento de reposições de EPI"
                                    : activeTab === "treinamentos"
                                    ? "Planejamento de treinamentos por período"
                                    : activeTab === "aso"
                                    ? "Planejamento de exames médicos por período"
                                    : "Planejamento e cronogramas"
                                }
                            </p>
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

                    {/* Resolve Button - Mobile Full Width */}
                    <Button
                        onClick={markAsResolved}
                        disabled={selectedAlerts.length === 0}
                        variant={selectedAlerts.length > 0 ? "default" : "secondary"}
                        className="w-full lg:w-auto flex items-center justify-center space-x-2"
                    >
                        <CheckCircle className="h-4 w-4" />
                        <span>Marcar como resolvido ({selectedAlerts.length})</span>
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

            {/* Abas - Alertas, EPI, Treinamentos e ASO */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="alertas">Alertas</TabsTrigger>
                    <TabsTrigger value="epi">EPI</TabsTrigger>
                    <TabsTrigger value="treinamentos">Treinamentos</TabsTrigger>
                    <TabsTrigger value="aso">ASO</TabsTrigger>
                </TabsList>

                <TabsContent value="alertas" className="space-y-6 mt-6">
                    {/* Cards de estatísticas por tipo - Estilo Minimalista */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Total Geral */}
                <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground">Total Geral</p>
                                <p className="text-2xl font-bold text-foreground">{alerts.length}</p>
                            </div>
                            <div className="p-3 rounded-lg bg-primary/10 text-primary border-primary/20">
                                <Users className="h-6 w-6" />
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                            Todos os alertas
                        </p>
                    </CardContent>
                </Card>

                {/* EPIs */}
                <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground">EPIs</p>
                                <p className="text-2xl font-bold text-foreground">
                                    {alerts.filter(a => a.type === 'epi').length}
                                </p>
                            </div>
                            <div className="p-3 rounded-lg bg-blue-50 text-blue-700 border-blue-200">
                                <AlertTriangle className="h-6 w-6" />
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                            Equipamentos vencendo
                        </p>
                    </CardContent>
                </Card>

                {/* Treinamentos */}
                <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground">Treinamentos</p>
                                <p className="text-2xl font-bold text-foreground">
                                    {alerts.filter(a => a.type === 'training').length}
                                </p>
                            </div>
                            <div className="p-3 rounded-lg bg-green-50 text-green-700 border-green-200">
                                <Clock className="h-6 w-6" />
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                            Renovações pendentes
                        </p>
                    </CardContent>
                </Card>

                {/* ASO */}
                <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div className="space-y-2">
                                <p className="text-sm font-medium text-muted-foreground">ASO</p>
                                <p className="text-2xl font-bold text-foreground">
                                    {alerts.filter(a => a.type === 'aso').length}
                                </p>
                            </div>
                            <div className="p-3 rounded-lg bg-purple-50 text-purple-700 border-purple-200">
                                <User className="h-6 w-6" />
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">
                            Exames médicos
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Desktop Table - Hidden on Mobile */}
            <Card className="hidden lg:block border-0 shadow-sm">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow className="border-b border-border/50">
                                <TableHead className="w-[50px] font-semibold text-foreground">
                                    <Checkbox
                                        checked={currentAlerts.length > 0 && currentAlerts.every(alert => selectedAlerts.includes(alert.id))}
                                        onCheckedChange={(checked) =>
                                            setSelectedAlerts(prev => {
                                                if (checked) {
                                                    // Adicionar todos os alertas da página atual
                                                    const newSelected = [...prev];
                                                    currentAlerts.forEach(alert => {
                                                        if (!newSelected.includes(alert.id)) {
                                                            newSelected.push(alert.id);
                                                        }
                                                    });
                                                    return newSelected;
                                                } else {
                                                    // Remover todos os alertas da página atual
                                                    return prev.filter(id => !currentAlerts.some(alert => alert.id === id));
                                                }
                                            })
                                        }
                                    />
                                </TableHead>
                                <TableHead className="font-semibold text-foreground">Colaborador</TableHead>
                                <TableHead className="font-semibold text-foreground">Matrícula</TableHead>
                                <TableHead className="font-semibold text-foreground">Setor</TableHead>
                                <TableHead className="font-semibold text-foreground">Tipo</TableHead>
                                <TableHead className="font-semibold text-foreground">Descrição</TableHead>
                                <TableHead className="font-semibold text-foreground">Qtd</TableHead>
                                <TableHead className="font-semibold text-foreground">Vencimento</TableHead>
                                <TableHead className="font-semibold text-foreground">Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {currentAlerts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-12">
                                        <div className="flex flex-col items-center space-y-3">
                                            <div className="p-4 rounded-full bg-primary/10 w-fit">
                                                <AlertTriangle className="h-12 w-12 text-primary/60" />
                                            </div>
                                            <div>
                                                <p className="text-lg font-semibold text-foreground">
                                                    {alerts.length === 0
                                                        ? "Nenhuma pendência encontrada!"
                                                        : "Nenhum resultado encontrado para sua busca."}
                                                </p>
                                                <p className="text-sm text-muted-foreground mt-1">
                                                    {alerts.length === 0
                                                        ? "Todos os itens estão em dia."
                                                        : "Tente ajustar os termos da pesquisa."}
                                                </p>
                                            </div>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                currentAlerts.map((alert) => (
                                    <TableRow
                                        key={alert.id}
                                        className={selectedAlerts.includes(alert.id) ? 'bg-muted/50' : ''}
                                    >
                                        <TableCell>
                                            <Checkbox
                                                checked={selectedAlerts.includes(alert.id)}
                                                onCheckedChange={() => toggleSelectAlert(alert.id)}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center space-x-3">
                                                <div className="p-2 bg-primary/10 rounded-full">
                                                    <User className="h-4 w-4 text-primary" />
                                                </div>
                                                <span className="font-medium">{alert.employeeName}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-mono text-sm">
                                            {alert.employeeMatricula}
                                        </TableCell>
                                        <TableCell>
                                            {alert.employeeDepartment}
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant="outline"
                                                className={
                                                    alert.type === 'epi' ? 'border-blue-200 text-blue-700 bg-blue-50' :
                                                    alert.type === 'training' ? 'border-green-200 text-green-700 bg-green-50' :
                                                    alert.type === 'aso' ? 'border-purple-200 text-purple-700 bg-purple-50' :
                                                    'border-gray-200 text-gray-700 bg-gray-50'
                                                }
                                            >
                                                {alert.type === 'epi' ? 'EPI' :
                                                 alert.type === 'training' ? 'Treinamento' :
                                                 alert.type === 'aso' ? 'ASO' : 'Outro'}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            <div className="space-y-1">
                                                <div className="font-medium">
                                                    {alert.type === 'epi' ? alert.equipmentDescription :
                                                     alert.type === 'training' ? alert.trainingType :
                                                     alert.type === 'aso' ? alert.examType :
                                                     'Não especificado'}
                                                </div>
                                                {alert.type === 'epi' && alert.equipmentCA && (
                                                    <div className="text-xs text-muted-foreground font-mono">
                                                        CA: {alert.equipmentCA}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="font-mono text-sm">
                                            {alert.quantity || '-'}
                                        </TableCell>
                                        <TableCell className="font-mono text-sm">
                                            {alert.nextReplacement
                                                ? new Date(alert.nextReplacement).toLocaleDateString('pt-BR')
                                                : "-"}
                                        </TableCell>
                                        <TableCell>
                                            <Badge
                                                variant={
                                                    alert.urgencyStatus === 'overdue' ? 'destructive' :
                                                    alert.urgencyStatus === 'urgent' ? 'secondary' : 'default'
                                                }
                                            >
                                                {alert.urgencyLabel}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            {/* Mobile Cards - Visible only on Mobile */}
            <div className="lg:hidden space-y-3">
                {currentAlerts.length === 0 ? (
                    <Card className="border-0 shadow-sm">
                        <CardContent className="p-8">
                            <div className="flex flex-col items-center space-y-3 text-center">
                                <AlertTriangle className="h-12 w-12 text-muted-foreground/50" />
                                <div className="space-y-1">
                                    <h3 className="font-medium">
                                        {alerts.length === 0
                                            ? "Nenhuma pendência encontrada!"
                                            : "Nenhum resultado encontrado para sua busca."}
                                    </h3>
                                    <p className="text-sm text-muted-foreground">
                                        {alerts.length === 0
                                            ? "Todos os itens estão em dia."
                                            : "Tente ajustar os termos da pesquisa."}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    currentAlerts.map((alert) => (
                        <Card
                            key={alert.id}
                            className={`border-0 shadow-sm ${selectedAlerts.includes(alert.id) ? 'ring-2 ring-primary/20 bg-muted/30' : ''}`}
                        >
                            <CardContent className="p-4">
                                <div className="space-y-3">
                                    {/* Header with Checkbox and Status */}
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-start space-x-3 flex-1 min-w-0">
                                            <Checkbox
                                                checked={selectedAlerts.includes(alert.id)}
                                                onCheckedChange={() => toggleSelectAlert(alert.id)}
                                                className="mt-1"
                                            />
                                            <div className="flex items-center space-x-3 flex-1 min-w-0">
                                                <div className="p-2 bg-primary/10 rounded-full">
                                                    <User className="h-4 w-4 text-primary" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h3 className="font-semibold text-base truncate">
                                                        {alert.employeeName}
                                                    </h3>
                                                    <p className="text-sm text-muted-foreground font-mono">
                                                        Mat: {alert.employeeMatricula}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                        <Badge
                                            variant={
                                                alert.urgencyStatus === 'overdue' ? 'destructive' :
                                                alert.urgencyStatus === 'urgent' ? 'secondary' : 'default'
                                            }
                                            className="ml-2 text-xs"
                                        >
                                            {alert.urgencyLabel}
                                        </Badge>
                                    </div>

                                    {/* Details Grid */}
                                    <div className="grid grid-cols-3 gap-3 text-sm">
                                        <div>
                                            <p className="text-muted-foreground text-xs uppercase tracking-wide">Setor</p>
                                            <p className="font-medium">{alert.employeeDepartment}</p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground text-xs uppercase tracking-wide">Tipo</p>
                                            <Badge
                                                variant="outline"
                                                className={`text-xs ${
                                                    alert.type === 'epi' ? 'border-blue-200 text-blue-700 bg-blue-50' :
                                                    alert.type === 'training' ? 'border-green-200 text-green-700 bg-green-50' :
                                                    alert.type === 'aso' ? 'border-purple-200 text-purple-700 bg-purple-50' :
                                                    'border-gray-200 text-gray-700 bg-gray-50'
                                                }`}
                                            >
                                                {alert.type === 'epi' ? 'EPI' :
                                                 alert.type === 'training' ? 'Treinamento' :
                                                 alert.type === 'aso' ? 'ASO' : 'Outro'}
                                            </Badge>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground text-xs uppercase tracking-wide">Quantidade</p>
                                            <p className="font-medium font-mono">{alert.quantity || '-'}</p>
                                        </div>
                                    </div>

                                    {/* Item Details */}
                                    <div>
                                        <p className="text-muted-foreground text-xs uppercase tracking-wide">
                                            {alert.type === 'epi' ? 'EPI' :
                                             alert.type === 'training' ? 'Treinamento' :
                                             alert.type === 'aso' ? 'Exame' : 'Item'}
                                        </p>
                                        <div className="mt-1">
                                            <p className="font-medium">
                                                {alert.type === 'epi' ? alert.equipmentDescription :
                                                 alert.type === 'training' ? alert.trainingType :
                                                 alert.type === 'aso' ? alert.examType :
                                                 'Não especificado'}
                                            </p>
                                            {alert.type === 'epi' && alert.equipmentCA && (
                                                <p className="text-xs text-muted-foreground font-mono">
                                                    CA: {alert.equipmentCA}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Due Date */}
                                    <div>
                                        <p className="text-muted-foreground text-xs uppercase tracking-wide">Vencimento</p>
                                        <p className="font-medium font-mono">
                                            {alert.nextReplacement
                                                ? new Date(alert.nextReplacement).toLocaleDateString('pt-BR')
                                                : "-"}
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>

            {/* Paginação Melhorada - Estilo Employees */}
            {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-6 pt-4 border-t">
                    {/* Informações da paginação */}
                    <div className="text-sm text-muted-foreground">
                        Mostrando {startIndex + 1} a {Math.min(endIndex, filteredAlerts.length)} de {filteredAlerts.length} registros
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
                </TabsContent>

                <TabsContent value="epi" className="space-y-6 mt-6">
                    {/* Filtros do Planejamento de EPI */}
                    <PlanningFilters
                        filters={planningFilters}
                        onFiltersChange={handlePlanningFiltersChange}
                        loading={planningLoading}
                        onApplyFilters={handleApplyPlanningFilters}
                        onResetFilters={handleResetPlanningFilters}
                    />

                    {/* Visualização Unificada do Planejamento de EPI */}
                    <PlanningUnified
                        data={planningData}
                        loading={planningLoading}
                        filters={planningFilters}
                    />
                </TabsContent>

                <TabsContent value="treinamentos" className="space-y-6 mt-6">
                    {/* Filtros do Cronograma de Treinamentos */}
                    <TrainingFilters
                        filters={trainingFilters}
                        onFiltersChange={handleTrainingFiltersChange}
                        loading={trainingLoading}
                        onApplyFilters={handleApplyTrainingFilters}
                        onResetFilters={handleResetTrainingFilters}
                    />

                    {/* Visualização dos Resultados de Treinamentos */}
                    <TrainingResults
                        data={trainingData}
                        loading={trainingLoading}
                        filters={trainingFilters}
                    />
                </TabsContent>

               <TabsContent value="aso" className="space-y-6 mt-6">
                    {/* Filtros do Cronograma de ASO */}
                    <ASOFilters
                        filters={asoFilters}
                        onFiltersChange={handleASOFiltersChange}
                        loading={asoLoading}
                        onApplyFilters={handleApplyASOFilters}
                        onResetFilters={handleResetASOFilters}
                    />

                    {/* Visualização dos Resultados de ASO */}
                    <ASOResults
                        data={asoData}
                        loading={asoLoading}
                        filters={asoFilters}
                    />
                </TabsContent>

            </Tabs>
        </div>
    );
};

export default Alerts;
