import { useAuth } from "../context/AuthContext"; // Certifique-se de que o caminho está correto
import { useEffect, useState } from "react";
import { getAllAlerts, updateAlertStatus } from "../services/alert.service";

// components
import Header from "../components/Header";
import SearchBar from "../components/SearchBar"; // Importa o componente de busca



const Alerts = () => {
    const { user, loading: authLoading } = useAuth(); // Obtenha o usuário logado e o estado de carregamento do AuthContext
    const [alerts, setAlerts] = useState([]); // Estado para armazenar os alertas
    const [filteredAlerts, setFilteredAlerts] = useState([]); // Estado para os alertas filtrados
    const [searchQuery, setSearchQuery] = useState(""); // Estado para a busca
    const [loading, setLoading] = useState(true); // Controle de carregamento
    const [selectedAlerts, setSelectedAlerts] = useState([]); // Estado para armazenar os itens selecionados

    const fetchAlerts = async () => {
        try {
            if (!user) {
                console.warn("Usuário não encontrado ou não logado.");
                setLoading(false);
                return;
            }

            setLoading(true);

            // Buscar alertas usando a API
            const alertsData = await getAllAlerts();

            // Filtrar alertas pendentes (tanto 'pending' quanto 'pendente')
            const pendingAlerts = alertsData.filter(alert =>
                alert.status === 'pending' || alert.status === 'pendente'
            );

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
    };




    // Função para marcar os alertas selecionados como resolvidos
    const markAsResolved = async () => {
        try {
            console.log("Marcando alertas como resolvidos:", selectedAlerts);
            for (const alertId of selectedAlerts) {
                await updateAlertStatus(alertId, "resolvido");
                console.log(`Alerta marcado como resolvido: ${alertId}`);
            }
            // Recarrega os alertas após a atualização
            fetchAlerts();
            // Limpa os alertas selecionados
            setSelectedAlerts([]);
        } catch (error) {
            console.error("Erro ao marcar como resolvido:", error);
        }
    };

    // Lida com a seleção de um alerta
    const toggleSelectAlert = (id) => {
        setSelectedAlerts((prev) =>
            prev.includes(id) ? prev.filter((alertId) => alertId !== id) : [...prev, id]
        );
    };

    // Função para atualizar os alertas filtrados
    const handleSearch = (query) => {
        setSearchQuery(query);
        if (!query) {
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
        setFilteredAlerts(filtered);
    };

    useEffect(() => {
        if (!authLoading) {
            fetchAlerts();
        }
    }, [authLoading]);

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



            <section className="max-w-[1366px] mx-auto mt-28 px-4 ">

                <section className="flex flex-col space-y-4">
                    {/* Cabeçalho com estatísticas */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <h1 className="font-semibold text-[#09090b] text-xl">
                                Pendências de EPI
                            </h1>
                            <div className="flex items-center space-x-2">
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                    Total: {alerts.length}
                                </span>
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                    🚨 Vencidos: {alerts.filter(a => a.urgencyStatus === 'overdue').length}
                                </span>
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                                    ⚠️ Urgentes: {alerts.filter(a => a.urgencyStatus === 'urgent').length}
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
                                className={`transition-colors shadow-sm text-sm py-2 px-4 border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer ${
                                    selectedAlerts.length > 0
                                        ? 'bg-green-600 text-white border-green-600 hover:bg-green-700'
                                        : 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                                }`}
                            >
                                <span className="font-semibold">
                                    Marcar como resolvido ({selectedAlerts.length})
                                </span>
                            </button>
                        </div>
                    </div>
                </section>

                <div className="max-w-[1366px] mt-[20px] md:mt-[20px] border rounded-md">
                    <table className="min-w-full divide-y-[1px] divide-gray-200 bg-white text-sm overflow-x-auto rounded-md  ">
                        <thead className="ltr:text-left rtl:text-right ">
                            <tr>
                                <th className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-500">
                                    <input
                                        type="checkbox"
                                        onChange={(e) =>
                                            setSelectedAlerts(
                                                e.target.checked ? alerts.map((alert) => alert.id) : []
                                            )
                                        }
                                        checked={selectedAlerts.length === alerts.length}
                                        className="h-4 w-4 mt-2 ml-2"
                                    />
                                </th>
                                <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-semibold text-gray-500">Colaborador</th>
                                <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-semibold text-gray-500">Matrícula</th>
                                <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-semibold text-gray-500">Setor</th>
                                <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-semibold text-gray-500">EPI (CA)</th>
                                <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-semibold text-gray-500">Qtd</th>
                                <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-semibold text-gray-500">Vencimento</th>
                                <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-semibold text-gray-500">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 ">
                            {filteredAlerts.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="text-center py-8">
                                        <div className="flex flex-col items-center space-y-2">
                                            <span className="text-4xl">🎉</span>
                                            <span className="text-lg font-medium text-gray-600">
                                                {alerts.length === 0
                                                    ? "Nenhuma pendência de EPI encontrada!"
                                                    : "Nenhum resultado encontrado para sua busca."}
                                            </span>
                                            <span className="text-sm text-gray-500">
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
                                    className={`cursor-pointer hover:bg-[#FAFAFA] ${
                                        alert.urgencyStatus === 'overdue' ? 'bg-red-50 border-l-4 border-red-500' :
                                        alert.urgencyStatus === 'urgent' ? 'bg-yellow-50 border-l-4 border-yellow-500' :
                                        'bg-white'
                                    }`}
                                >
                                    <td className="py-2 pl-2">
                                        <input
                                            type="checkbox"
                                            onChange={() => toggleSelectAlert(alert.id)}
                                            checked={selectedAlerts.includes(alert.id)}
                                            className="h-4 w-4 mt-2 ml-2"
                                        />
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4 font-semibold text-[#09090b]">
                                        {alert.employeeName}
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4 font-medium text-gray-600">
                                        {alert.employeeMatricula}
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4 font-medium text-gray-600">
                                        {alert.employeeDepartment}
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4 font-semibold text-[#09090b]">
                                        <div className="flex flex-col">
                                            <span>{alert.equipmentDescription}</span>
                                            <span className="text-xs text-gray-500">CA: {alert.equipmentCA}</span>
                                        </div>
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4 font-medium text-gray-600">
                                        {alert.quantity}
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4 font-semibold text-[#09090b]">
                                        {alert.nextReplacement
                                            ? new Date(alert.nextReplacement).toLocaleDateString('pt-BR')
                                            : "-"}
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4">
                                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                            alert.urgencyStatus === 'overdue'
                                                ? 'bg-red-100 text-red-800'
                                                : alert.urgencyStatus === 'urgent'
                                                ? 'bg-yellow-100 text-yellow-800'
                                                : 'bg-green-100 text-green-800'
                                        }`}>
                                            {alert.urgencyStatus === 'overdue' && '🚨 '}
                                            {alert.urgencyStatus === 'urgent' && '⚠️ '}
                                            {alert.urgencyStatus === 'normal' && '✅ '}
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
        </>
    );
};

export default Alerts;
