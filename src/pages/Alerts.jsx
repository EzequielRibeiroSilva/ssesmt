import { useEffect, useState } from "react";
import { collection, query, where, getDocs, getDoc, doc as firestoreDoc } from "firebase/firestore";
import { db } from "../firebase-config";

// components
import Header from "../components/Header";

const Alerts = () => {
    const [alerts, setAlerts] = useState([]); // Estado para armazenar os alertas
    const [loading, setLoading] = useState(true); // Controle de carregamento

    // Função para buscar alertas do Firestore
    const fetchAlerts = async () => {
        try {
            const today = new Date();
            const sevenDaysLater = new Date(today);
            sevenDaysLater.setDate(today.getDate() + 7);

            console.log("Data de hoje:", today);
            console.log("Data limite (7 dias):", sevenDaysLater);

            // Busca os documentos na coleção equipmentDeliveries
            const q = query(
                collection(db, "equipmentDeliveries"),
                where("nextReplacement", "<=", sevenDaysLater) // Alerta até 7 dias ou atrasados
            );

            const querySnapshot = await getDocs(q);

            if (querySnapshot.empty) {
                console.warn("Nenhum documento encontrado para o filtro aplicado.");
            } else {
                console.log("Documentos retornados pelo Firestore:", querySnapshot.docs.map(doc => doc.data()));
            }

            const alertsData = await Promise.all(
                querySnapshot.docs.map(async (deliveryDoc) => {
                    const data = deliveryDoc.data();

                    // Busca dados do colaborador com base no ID do empregado
                    let employeeData = { name: "Nome não informado", funcao: "Função não informada", setor: "Setor não informado" };

                    if (data.employeeId) {
                        const employeeRef = firestoreDoc(db, "collaborators", data.employeeId);
                        const employeeSnap = await getDoc(employeeRef);

                        if (employeeSnap.exists()) {
                            employeeData = employeeSnap.data();
                        } else {
                            console.warn(`Colaborador não encontrado para ID: ${data.employeeId}`);
                        }
                    }

                    return {
                        id: deliveryDoc.id,
                        ...data,
                        employeeName: employeeData.name,
                        employeeRole: employeeData.funcao,
                        employeeDepartment: employeeData.setor,
                        nextReplacement: new Date(data.nextReplacement.seconds * 1000), // Converte o Timestamp
                    };
                })
            );

            console.log("Dados finais para exibição:", alertsData);
            setAlerts(alertsData); // Salva os dados no estado
        } catch (error) {
            console.error("Erro ao buscar alertas:", error);
        } finally {
            setLoading(false); // Finaliza o carregamento
        }
    };

    useEffect(() => {
        fetchAlerts();
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <p>Carregando alertas...</p>
            </div>
        );
    }

    return (
        <>
            <section>
                <Header />
            </section>

            <section className="max-w-[1366px] mx-auto mt-28 px-4">
                <h2 className="text-lg font-bold text-gray-800 mb-4">Pendências de EPIs</h2>
                <div className="overflow-hidden shadow-md rounded-lg border border-gray-200">
                    <table className="min-w-full divide-y-[1px] divide-gray-200 bg-white text-sm">
                        <thead className="ltr:text-left rtl:text-right">
                            <tr>
                                <th className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">
                                    Colaborador
                                </th>
                                <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-medium text-gray-900">
                                    Função
                                </th>
                                <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-medium text-gray-900">
                                    Setor
                                </th>
                                <th className="text-left whitespace-nowrap py-4 font-medium text-gray-900">
                                    EPI
                                </th>
                                <th className="text-left whitespace-nowrap py-4 font-medium text-gray-900">
                                    Quantidade
                                </th>
                                <th className="text-left whitespace-nowrap py-4 font-medium text-gray-900">
                                    Reposição
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {alerts.length > 0 ? (
                                alerts.map((alert) => (
                                    <tr key={alert.id} className="cursor-pointer hover:bg-gray-100">
                                        <td className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">
                                            {alert.employeeName || "Nome não informado"}
                                        </td>
                                        <td className="text-left whitespace-nowrap py-4 hidden md:table-cell font-medium text-gray-900">
                                            {alert.employeeRole || "Função não informada"}
                                        </td>
                                        <td className="text-left whitespace-nowrap py-4 hidden md:table-cell font-medium text-gray-900">
                                            {alert.employeeDepartment || "Setor não informado"}
                                        </td>
                                        <td className="text-left whitespace-nowrap py-4 font-medium text-gray-900">
                                            {alert.description || "EPI não informado"}
                                        </td>
                                        <td className="text-left whitespace-nowrap py-4 font-medium text-gray-900">
                                            {alert.quantity || 0}
                                        </td>
                                        <td className="text-left whitespace-nowrap py-4 font-medium text-gray-900">
                                            {alert.nextReplacement
                                                ? alert.nextReplacement.toLocaleDateString("pt-BR")
                                                : "-"}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="6" className="text-center py-4 text-gray-500">
                                        Nenhum alerta encontrado.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </>
    );
};

export default Alerts;
