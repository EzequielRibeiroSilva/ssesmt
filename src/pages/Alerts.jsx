import { useAuth } from "../context/AuthContext"; // Certifique-se de que o caminho está correto
import { useUnit } from "../context/UnitContext";
import { useEffect, useState, useCallback } from "react";
import { getPendingAlerts, updateAlertStatus, deleteAlert } from "../services/alert.service";

// components
import Header from "../components/Header";
import SearchBar from "../components/SearchBar"; // Importa o componente de busca



const Alerts = () => {
    const { user, loading: authLoading } = useAuth(); // Obtenha o usuário logado e o estado de carregamento do AuthContext
    const { selectedUnit, isMultiUnit } = useUnit(); // Recupera a unidade selecionada
    const [alerts, setAlerts] = useState([]); // Estado para armazenar os alertas
    const [filteredAlerts, setFilteredAlerts] = useState([]); // Estado para os alertas filtrados
    const [searchQuery, setSearchQuery] = useState(""); // Estado para a busca
    const [loading, setLoading] = useState(true); // Controle de carregamento
    const [selectedAlerts, setSelectedAlerts] = useState([]); // Estado para armazenar os itens selecionados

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

                return {
                    ...alert,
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
                    daysUntilDue: diffDays,
                    urgencyStatus,
                    urgencyLabel,
                };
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
    };

    useEffect(() => {
        if (!authLoading && selectedUnit) {
            fetchAlerts();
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
            <div className="flex items-center justify-center h-screen">
                <p>Carregando...</p>
            </div>
        );
    }




    return (
        <>
            <section>
                <Header />
            </section>



            <section className="mt-28">
                <section className="max-w-[1366px] mx-auto">
                    {/* Cabeçalho com estatísticas */}
                    <section className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <div>
                                <h1 className="text-[#09090b] text-xl">
                                    Pendências de EPI
                                </h1>
                                {selectedUnit && (
                                    <p className="text-sm text-gray-600 mt-1">
                                        {isMultiUnit ? `Unidade: ${selectedUnit.name}` : selectedUnit.name}
                                        {selectedUnit.isMainUnit && (
                                            <span className="ml-2 text-xs bg-green-100 text-green-800 px-1 rounded">
                                                Matriz
                                            </span>
                                        )}
                                    </p>
                                )}
                            </div>
                            <div className="flex items-center space-x-2">
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-800">
                                    Total: {alerts.length}
                                </span>
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                                    Vencidos: {alerts.filter(a => a.urgencyStatus === 'overdue').length}
                                </span>
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800">
                                    Urgentes: {alerts.filter(a => a.urgencyStatus === 'urgent').length}
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center space-x-2">
                            <SearchBar
                                onSearch={handleSearch}
                                placeholder="Pesquise um colaborador"
                            />
                            <button
                                onClick={markAsResolved}
                                disabled={selectedAlerts.length === 0}
                                className={`transition-colors shadow-sm py-2 px-4 border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer ${
                                    selectedAlerts.length > 0
                                        ? 'bg-green-800 text-white border-green-800 hover:bg-green-700'
                                        : ' border-gray-300 cursor-not-allowed'
                                }`}
                            >
                                <span>
                                    Marcar como resolvido ({selectedAlerts.length})
                                </span>
                            </button>
                        </div>
                    </section>

                    <section className="mt-6">
                    <div className="rounded-md border">
                    <table className="w-full">
                        <thead>
                            <tr className="border-b transition-colors hover:bg-muted/50">
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                                    <input
                                        type="checkbox"
                                        onChange={(e) =>
                                            setSelectedAlerts(
                                                e.target.checked ? filteredAlerts.map((alert) => alert.id) : []
                                            )
                                        }
                                        checked={selectedAlerts.length === filteredAlerts.length && filteredAlerts.length > 0}
                                        className="h-4 w-4"
                                    />
                                </th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Colaborador</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Matrícula</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Setor</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">EPI (CA)</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Qtd</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Vencimento</th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredAlerts.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="p-4 text-center">
                                        <div className="flex flex-col items-center space-y-2">
                                            <span className="text-4xl">🎉</span>
                                            <span className="text-lg text-gray-600">
                                                {alerts.length === 0
                                                    ? "Nenhuma pendência de EPI encontrada!"
                                                    : "Nenhum resultado encontrado para sua busca."}
                                            </span>
                                            <span className="text-gray-500">
                                                {alerts.length === 0
                                                    ? "Todos os EPIs estão em dia."
                                                    : "Tente ajustar os termos da pesquisa."}
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredAlerts.map((alert) => (
                                <tr
                                    key={alert.id}
                                    className={`border-b transition-colors hover:bg-muted/50 ${
                                        selectedAlerts.includes(alert.id)
                                            ? 'bg-green-100 border-l-4 border-green-800'
                                            : ''
                                    }`}
                                >
                                    <td className="p-4 align-middle">
                                        <input
                                            type="checkbox"
                                            onChange={() => toggleSelectAlert(alert.id)}
                                            checked={selectedAlerts.includes(alert.id)}
                                            className="h-4 w-4"
                                        />
                                    </td>
                                    <td className="p-4 align-middle font-medium">
                                        {alert.employeeName}
                                    </td>
                                    <td className="p-4 align-middle no-capitalize">
                                        {alert.employeeMatricula}
                                    </td>
                                    <td className="p-4 align-middle">
                                        {alert.employeeDepartment}
                                    </td>
                                    <td className="p-4 align-middle">
                                        <div className="flex flex-col">
                                            <span className="font-medium">{alert.equipmentDescription}</span>
                                            <span className="text-xs text-gray-500 no-capitalize">CA: {alert.equipmentCA}</span>
                                        </div>
                                    </td>
                                    <td className="p-4 align-middle no-capitalize">
                                        {alert.quantity}
                                    </td>
                                    <td className="p-4 align-middle no-capitalize">
                                        {alert.nextReplacement
                                            ? new Date(alert.nextReplacement).toLocaleDateString('pt-BR')
                                            : "-"}
                                    </td>
                                    <td className="p-4 align-middle">
                                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${
                                            alert.urgencyStatus === 'overdue'
                                                ? 'bg-green-100 text-green-800'
                                                : alert.urgencyStatus === 'urgent'
                                                ? 'bg-yellow-100 text-yellow-800'
                                                : 'bg-green-100 text-green-800'
                                        }`}>
                                            {alert.urgencyLabel}
                                        </span>
                                    </td>
                                </tr>
                                ))
                            )}
                        </tbody>

                    </table>
                    </div>
                    </section>
                </section>
            </section>
        </>
    );
};

export default Alerts;
