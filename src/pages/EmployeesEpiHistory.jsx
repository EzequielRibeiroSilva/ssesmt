import { useRef, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useReactToPrint } from "react-to-print"; // Importação corrigida

// Components
import Header from "../components/Header";

const EmployeesEpiHistory = () => {
  const { id } = useParams(); // Captura o parâmetro da URL
  const contentDocument = useRef();

  useEffect(() => {
    // Diagnóstico para verificar o ID
    console.log("EmployeesEpiHistory está carregando.");
    console.log("ID do colaborador:", id);

    // Diagnóstico de conteúdo do documento
    if (contentDocument.current) {
      console.log("O ref para impressão está funcionando corretamente.");
    }
  }, [id]);

  const handlePrint = useReactToPrint({
    content: () => contentDocument.current,
  });

  return (
    <section>
        <section>
        <Header/>
        </section>

        <section>
        <section className="max-w-[1366px] h-screen mx-auto bg-gray- md:bg-white lg:bg-white xl:bg-white ">
      {/* Botão para imprimir */}
      <section className="max-w-[1366px] flex justify-end m-2">
        <button
          onClick={handlePrint}
          className="flex items-center text-sm bg-[#E7F8F4] text-[#257738] mt-4 mr-2 px-2 py-2 rounded-lg shadow"
        >
          Imprimir Ficha de EPI
        </button>
      </section>

      {/* Área de conteúdo para impressão */}
      <div ref={contentDocument} className="p-5">
        <div className="border-b border-black p-2 mb-3">
          <h2 className="text-center font-bold">Ficha de Entrega de E.P.I.</h2>
        </div>
        <div className="text-sm">
          <p>Nome: Nome do Colaborador</p>
          <p>Matrícula: 123456</p>
          <p>Setor: Operações</p>
          <p>Status: Ativo</p>
          <p>Função: Operador de Máquinas</p>
          <p>Admissão: 01/01/2020</p>
        </div>
        <div className="mt-5">
          <h3 className="font-bold mb-2">Equipamentos Fornecidos:</h3>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Item
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Descrição
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data de Entrega
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Assinatura
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              <tr>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  1
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  Capacete
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  01/01/2021
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  [Assinatura]
                </td>
              </tr>
              {/* Repetir para outros itens */}
            </tbody>
          </table>
        </div>
      </div>
    </section>
        </section>
    </section>
  );
};

export default EmployeesEpiHistory;
