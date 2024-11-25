import { useRef, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useReactToPrint } from "react-to-print";
import { doc, getDoc, collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { db } from "../firebase-config";
import { useAuth } from "../context/AuthContext";

// Components
import Header from "../components/Header";
import RegisterEpiDeliveryForm from "../components/RegisterEpiDeliveryForm";

const EmployeesEpiHistory = () => {
  const { id } = useParams(); // Captura o parâmetro da URL
  const contentDocument = useRef();
  const [employee, setEmployee] = useState(null); // Estado para armazenar os dados do colaborador
  const [loading, setLoading] = useState(true); // Estado para controle de carregamento
  const [isRegisterFormOpen, setIsRegisterFormOpen] = useState(false); // Estado para controlar o modal do formulário
  const [deliveryHistory, setDeliveryHistory] = useState([]); // Histórico de entregas
  const { user } = useAuth(); // Obtém informações do usuário logado

  // Função para buscar os dados do colaborador
  const fetchEmployeeData = async () => {
    try {
      const docRef = doc(db, "collaborators", id); // Referência ao documento do colaborador no Firestore
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        setEmployee({ id: docSnap.id, ...docSnap.data() }); // Salva os dados do colaborador no estado
        console.log("Dados do colaborador carregados:", { id: docSnap.id, ...docSnap.data() });
      } else {
        console.error("Nenhum colaborador encontrado com este ID.");
      }
    } catch (error) {
      console.error("Erro ao buscar dados do colaborador:", error);
    }
  };

  // Função para buscar o histórico de entregas do colaborador
  const fetchDeliveryHistory = async () => {
    try {
      const q = query(
        collection(db, "equipmentDeliveries"),
        where("employeeId", "==", id),
        orderBy("deliveryDate", "desc") // Ordena por data de entrega em ordem decrescente
      );

      console.log("Executando consulta Firestore...");
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        const history = querySnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        setDeliveryHistory(history); // Salva o histórico no estado
        console.log("Histórico de entregas carregado (ordenado):", history);
      } else {
        console.warn("Nenhum registro encontrado para o colaborador.");
        setDeliveryHistory([]); // Zera o histórico caso nenhum registro seja encontrado
      }
    } catch (error) {
      console.error(
        "Erro ao buscar o histórico de entregas. Verifique a consulta e os índices no Firestore:",
        error
      );
    }
  };




  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true); // Define o estado como carregando
        await fetchEmployeeData(); // Busca os dados do colaborador
        await fetchDeliveryHistory(); // Busca o histórico de entregas
      } catch (error) {
        console.error("Erro ao carregar os dados:", error);
      } finally {
        setLoading(false); // Finaliza o estado de carregamento
      }
    };

    fetchData();
  }, [id]);


  const handlePrint = useReactToPrint({
    content: () => contentDocument.current,
  });

  const handleOpenRegisterForm = () => {
    setIsRegisterFormOpen(true);
  };

  const handleCloseRegisterForm = () => {
    setIsRegisterFormOpen(false);
  };

  const handleSaveFormData = async (formData) => {
    console.log("Dados recebidos do formulário:", formData);

    // Atualizar o histórico após salvar no Firestore
    await fetchDeliveryHistory();

    setIsRegisterFormOpen(false); // Fecha o modal do formulário
  };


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
    <>
      <section>
        <Header />
      </section>

      <section className="mt-24">
        <section className="max-w-[1366px] h-screen mx-auto bg-gray- md:bg-white lg:bg-white xl:bg-white">
          {/* Ações */}
          <section className="max-w-[1366px] h-[30px] flex flex-col sm:flex-row m-2 justify-between mt-6">
            <h1 className="pt-6 ml-2 sm:mb-0 font-bold text-sm text-[#257738]">
              Ficha de EPI do colaborador
            </h1>

            <section className="flex items-center sm:flex">
              <button
                onClick={handlePrint}
                className="flex items-center text-sm text-[#A6A6A6] border mt-4 mr-2 px-2 py-2 rounded-md sm:mb-0 shadow"
              >
                <div className="mr-2 font-bold text-[#A6A6A6]">Baixar ficha de EPI</div>
              </button>

              <button
                onClick={handleOpenRegisterForm}
                className="flex items-center bg-[#E7F8F4] text-[#257738] mt-4 mr-2 px-2 py-2 rounded-lg text-sm shadow"
              >
                <div className="mr-1 font-bold text-[#257738]">Registrar Entrega</div>
              </button>
            </section>
          </section>

          {/* Área para ser impressa */}
          <section className="hidden md:table-cell">
            <div ref={contentDocument} className="mt-3 mx-2 border-black border-[1px]">
              <div className="w-full h-[30px] bg-gray-400 flex items-center justify-center border-black border-b-[1px]">
                <p className="text-sm font-bold">
                  FICHA DE ENTREGA DE E.P.I - EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL
                </p>
              </div>
              <div className="w-full h-[30px] flex items-center justify-center border-black border-b-[1px]">
                <p className="text-sm font-bold">
                  SETOR DE SEGURANÇA DO TRABALHO TERMO DE COMPROMISSO DE ENTREGA DE
                  E.P.I.
                </p>
              </div>

              {/* Tabela de informações do colaborador */}
              <div className="w-full h-[30px] border-b border-black flex items-center justify-start">
                <div className="w-[40%] ml-2 h-full text-sm border-r-[1px] border-black flex items-center">
                  Nome:{" "}
                  <span className="ml-2 font-bold text-sm">{employee.name}</span>
                </div>
                <div className="w-[20%] h-full ml-2 text-sm border-r-[1px] border-black flex items-center">
                  Matrícula: <span className="ml-2 font-bold">{employee.matricula}</span>
                </div>
                <div className="w-[20%] h-full ml-2 text-sm border-r-[1px] border-black flex items-center">
                  Status: <span className="ml-2 font-bold text-sm">{employee.status}</span>
                </div>
                <div className="w-[20%] h-full ml-2 text-sm flex items-center">
                  Setor: <span className="ml-2 font-bold text-sm">{employee.setor}</span>
                </div>
              </div>

              <div className="w-full h-[30px] flex items-center border-b border-black">
                <div className="w-[25%] h-full ml-2 text-sm border-r-[1px] border-black flex items-center">
                  Função:{" "}
                  <span className="ml-2 font-bold text-sm">{employee.funcao}</span>
                </div>
                <div className="w-[25%] h-full text-sm ml-2 border-r-[1px] border-black flex items-center">
                  Admissão:{" "}
                  <span className="ml-2 font-bold text-sm">
                    {new Date(employee.admissao.seconds * 1000).toLocaleDateString()}
                  </span>
                </div>
                <div className="w-[50%] h-full ml-2 text-sm flex items-center">
                  Empresa:{" "}
                  <span className="ml-2 font-bold text-sm">
                    {user?.companyName || "Empresa não identificada"}
                  </span>
                </div>
              </div>

              {/* Informativos da ficha */}
              <section className="max-w-[1366px] h-[230px] px-10 py-10 border-b border-black">
                <h1 className="text-xs font-medium mb-5">Declaro que:</h1>
                <p className="text-xs mb-5 mr-10">
                  1 - Recebi da empresa os equipamentos de proteção individual – EPI
                  abaixo relacionados, comprometendo-me a utilizá-los na execução
                  de minhas tarefas e atividades, zelando pela sua conservação e
                  devolvê-los em caso de desligamento.
                </p>
                <p className="text-xs mb-5">
                  2 - Estou ciente de que o descumprimento das normas implicará em
                  medidas cabíveis, conforme a legislação vigente.
                </p>
                <p className="text-xs">
                  3 - Caso ocorra perda ou dano dos equipamentos, autorizo a dedução
                  dos valores do meu salário, conforme estipulado pela empresa.
                </p>
              </section>

              {/* Histórico de entregas */}
              <div className="mt-4">
                <h2 className="text-sm font-bold text-center mb-2">
                  Histórico de Entregas
                </h2>
                <table className="w-full border-collapse border border-black text-sm">
                  <thead>
                    <tr>
                      <th className="border border-black px-2 py-1 w-24">C.A</th>
                      <th className="border border-black px-2 py-1 w-24">Quantidade</th>
                      <th className="border border-black px-2 py-1 w-96">Descrição</th>
                      <th className="border border-black px-2 py-1 w-32">Data</th>
                      <th className="border border-black px-2 py-1 w-40">Próxima Reposição</th>
                      <th className="border border-black px-2 py-1 w-60">Assinatura</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deliveryHistory.length > 0 ? (
                      deliveryHistory.map((item) => (
                        <tr key={item.id}>
                          <td className="border border-black px-2 py-1 text-center align-middle">{item.equipmentCA}</td>
                          <td className="border border-black px-2 py-1 text-center align-middle">{item.quantity}</td>
                          <td className="border border-black px-2 py-1 text-center align-middle">{item.description}</td>
                          <td className="border border-black px-2 py-1 text-center align-middle">
                            {item.deliveryDate
                              ? new Date(item.deliveryDate.seconds * 1000).toISOString().split('T')[0].split('-').reverse().join('/')
                              : "-"}
                          </td>

                          <td className="border border-black px-2 py-1 text-center align-middle">
                            {item.nextReplacement
                              ? new Date(item.nextReplacement.seconds * 1000).toISOString().split('T')[0].split('-').reverse().join('/')
                              : "-"}
                          </td>

                          <td className="border border-black px-2 py-1 text-center align-middle">
                            {item.signature && (
                              <img
                                src={item.signature}
                                alt="Assinatura do Colaborador"
                                className="h-20 w-auto object-contain rotate-90 mx-auto"
                              />
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="text-center py-2">
                          Nenhum histórico de entrega encontrado.
                        </td>
                      </tr>
                    )}
                  </tbody>

                </table>
              </div>
            </div>
          </section>
        </section>
      </section>

      {/* Modal do formulário */}
      {isRegisterFormOpen && (
        <RegisterEpiDeliveryForm
          onClose={handleCloseRegisterForm}
          onSave={handleSaveFormData}
          employeeId={employee.id} // Passando o ID do colaborador
          registeredBy={user.uid} // Passando o ID do usuário logado
        />
      )}
    </>
  );
};

export default EmployeesEpiHistory;
