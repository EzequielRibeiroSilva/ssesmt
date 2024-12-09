import { useAuth } from "../context/AuthContext"; // Certifique-se de que o caminho está correto
import { useEffect, useState } from "react";
import { collection, query, where, getDocs, getDoc, doc as firestoreDoc, updateDoc } from "firebase/firestore";
import { db } from "../firebase-config";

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
            const today = new Date(); // Data atual
            const sevenDaysFromNow = new Date(today); // Data daqui a 7 dias
            sevenDaysFromNow.setDate(today.getDate() + 7);

            console.log("Data de hoje:", today);
            console.log("Data limite (7 dias a partir de hoje):", sevenDaysFromNow);

            // Passo 1: Obter os IDs dos colaboradores associados ao usuário logado
            const collaboratorsQuery = query(
                collection(db, "collaborators"),
                where("userId", "==", user.uid) // Certifica-se de filtrar os colaboradores pelo ID do usuário logado
            );
            const collaboratorsSnapshot = await getDocs(collaboratorsQuery);

            if (collaboratorsSnapshot.empty) {
                console.warn("Nenhum colaborador encontrado para o usuário logado.");
                setAlerts([]); // Zera a lista de alertas
                setFilteredAlerts([]);
                setLoading(false);
                return;
            }

            const employeeIds = collaboratorsSnapshot.docs.map((doc) => doc.id);
            console.log("IDs dos colaboradores:", employeeIds);

            // Passo 2: Buscar alertas na coleção "equipmentDeliveries" com base nos IDs dos colaboradores
            const deliveriesQuery = query(
                collection(db, "equipmentDeliveries"),
                where("employeeId", "in", employeeIds), // Filtra pelos colaboradores associados
                where("status", "==", "pendente"),
                where("nextReplacement", "<=", sevenDaysFromNow) // Inclui EPIs cuja reposição está próxima ou atrasada
            );

            const deliveriesSnapshot = await getDocs(deliveriesQuery);

            if (deliveriesSnapshot.empty) {
                console.warn("Nenhum alerta encontrado para os colaboradores associados.");
                setAlerts([]); // Zera a lista de alertas
                setFilteredAlerts([]);
                setLoading(false);
                return;
            }

            const alertsData = await Promise.all(
                deliveriesSnapshot.docs.map(async (deliveryDoc) => {
                    const data = deliveryDoc.data();

                    // Busca dados do colaborador
                    let employeeData = { name: "Nome não informado", funcao: "Função não informada", setor: "Setor não informado" };

                    if (data.employeeId) {
                        const employeeRef = firestoreDoc(db, "collaborators", data.employeeId);
                        const employeeSnap = await getDoc(employeeRef);

                        if (employeeSnap.exists()) {
                            employeeData = employeeSnap.data();
                        }
                    }

                    return {
                        id: deliveryDoc.id,
                        ...data,
                        employeeName: employeeData.name,
                        employeeRole: employeeData.funcao,
                        employeeDepartment: employeeData.setor,
                        nextReplacement: data.nextReplacement
                            ? new Date(data.nextReplacement.seconds * 1000) // Corrige o formato do campo Timestamp
                            : null,
                    };
                })
            );

            console.log("Dados finais para exibição:", alertsData);
            setAlerts(alertsData); // Salva os dados no estado
            setFilteredAlerts(alertsData); // Inicialmente, todos os alertas são exibidos
        } catch (error) {
            console.error("Erro ao buscar alertas:", error);
        } finally {
            setLoading(false); // Finaliza o carregamento
        }
    };




    // Função para marcar os alertas selecionados como resolvidos
    const markAsResolved = async () => {
        try {
            console.log("Marcando alertas como resolvidos:", selectedAlerts);
            for (const alertId of selectedAlerts) {
                const alertRef = firestoreDoc(db, "equipmentDeliveries", alertId);
                await updateDoc(alertRef, { status: "resolvido" });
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

                {/* Filtros */}
                <section className="max-w-[1366px] flex items-center mt-10">
                    <button className="mr-2 transition-colors shadow-sm text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer">
                        Ativos
                    </button>
                    <button className="mr-2 transition-colors shadow-sm text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer">
                        Afastados
                    </button>
                    <button className="mr-2 transition-colors shadow-sm text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer">
                        Desligados
                    </button>
                </section>

                <section className="flex items-center justify-between mb-4">
                    <h1 className="text-[#257738] mt-6 ml- mb-2 sm:mb-0 font-bold">Pendências de EPI</h1>
                    <div className="flex items-center justify-between">

                        <SearchBar
                            onSearch={handleSearch}
                            placeholder="Pesquise um colaborador"
                        />
                        <button
                            onClick={markAsResolved}
                            className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer mr-2 hover:bg-[#257738] hover:text-white"
                        >
                            Marcar Como Resolvido
                        </button>
                    </div>
                </section>

                <div className="overflow-hidden">
                    <table className="min-w-full divide-y-[1px] divide-gray-200 bg-white text-sm overflow-x-auto rounded-lg border-2 border-gray-500">
                        <thead className="ltr:text-left rtl:text-right border-2 border-gray-600">
                            <tr>
                                <th className="text-left whitespace-nowrap pl-2 font-medium text-gray-900">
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
                                <th className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">Colaborador</th>
                                <th className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">Função</th>
                                <th className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">Setor</th>
                                <th className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">EPI</th>
                                <th className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">Quantidade</th>
                                <th className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">Reposição</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                        {filteredAlerts.map((alert) => (
                                <tr key={alert.id} className="cursor-pointer hover:bg-gray-100 border-l-2 border-b-2 border-r-2 border-gray-600">
                                    <td className="py-2 pl-2">
                                        <input
                                            type="checkbox"
                                            onChange={() => toggleSelectAlert(alert.id)}
                                            checked={selectedAlerts.includes(alert.id)}
                                            className="h-4 w-4 mt-2 ml-2"
                                        />
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">
                                        {alert.employeeName || "Nome não informado"}
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">
                                        {alert.employeeRole || "Função não informada"}
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">
                                        {alert.employeeDepartment || "Setor não informado"}
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">
                                        {alert.description || "EPI não informado"}
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">
                                        {alert.quantity || 0}
                                    </td>
                                    <td className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">
                                        {alert.nextReplacement
                                            ? new Date(alert.nextReplacement).toISOString().split("T")[0].split("-").reverse().join("/")
                                            : "-"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>

                    </table>
                </div>
            </section>
        </>
    );
};

export default Alerts;
