import React, { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { db } from "../firebase-config";

const CollaboratorHistoryTable = ({ isOpen, employeeId, onClose }) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        // Busca os dados da coleção `collaboratorHistory` para o colaborador
        const historyQuery = query(
          collection(db, "collaboratorHistory"),
          where("employeeId", "==", employeeId),
          orderBy("timestamp", "desc") // Ordena do mais recente ao mais antigo
        );

        const historySnapshot = await getDocs(historyQuery);
        const historyData = historySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        setHistory(historyData);
        setLoading(false);
      } catch (error) {
        console.error("Erro ao buscar histórico de edições:", error);
        setLoading(false);
      }
    };

    if (isOpen) fetchHistory();
  }, [employeeId, isOpen]);

  if (!isOpen) return null; // Retorna null se o modal não estiver aberto

  return (
    <div className="fixed inset-0 bg-gray-700 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white p-8 w-[600px] rounded-lg">
        <h2 className="text-1xl font-bold mb-4 text-[#257738]">
          Histórico de Edições
        </h2>

        {loading ? (
          <p>Carregando histórico...</p>
        ) : history.length === 0 ? (
          <p>Nenhum histórico de edições encontrado.</p>
        ) : (
          <table className="w-full border-collapse border border-gray-300">
            <thead>
              <tr className="bg-gray-200">
                <th className="border border-gray-300 px-4 py-2">Data</th>
                <th className="border border-gray-300 px-4 py-2">Campo Alterado</th>
                <th className="border border-gray-300 px-4 py-2">Valor Anterior</th>
                <th className="border border-gray-300 px-4 py-2">Valor Atual</th>
              </tr>
            </thead>
            <tbody>
              {history.map((edit) => (
                <tr key={edit.id}>
                  <td className="border border-gray-300 px-4 py-2">
                    {edit.timestamp
                      ? new Date(edit.timestamp.seconds * 1000).toLocaleString("pt-BR", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })
                      : "-"}
                  </td>
                  <td className="border border-gray-300 px-4 py-2">
                    {Object.keys(edit.changes).join(", ")}
                  </td>
                  <td className="border border-gray-300 px-4 py-2">
                    {Object.entries(edit.changes)
                      .map(([key, value]) => value.before || "-")
                      .join(", ")}
                  </td>
                  <td className="border border-gray-300 px-4 py-2">
                    {Object.entries(edit.changes)
                      .map(([key, value]) => value.after || "-")
                      .join(", ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="flex justify-end mt-4">
          <button
            onClick={onClose}
            className="bg-gray-300 px-4 py-2 rounded-md font-semibold"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

CollaboratorHistoryTable.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  employeeId: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default CollaboratorHistoryTable;
