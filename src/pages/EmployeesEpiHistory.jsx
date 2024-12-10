import { useRef, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { doc, getDoc, collection, query, where, getDocs, orderBy, updateDoc, addDoc } from "firebase/firestore";
import { db } from "../firebase-config";
import { useAuth } from "../context/AuthContext";

import generatePDF, { Margin } from 'react-to-pdf';

// Components
import Header from "../components/Header";
import RegisterEpiDeliveryForm from "../components/RegisterEpiDeliveryForm";
import EditCollaboratorForm from "../components/EditCollaboratorForm";
import CollaboratorHistoryTable from "../components/CollaboratorHistoryTable";


const EmployeesEpiHistory = () => {
  const { id } = useParams(); // Captura o parâmetro da URL
  const [employee, setEmployee] = useState(null); // Dados do colaborador
  const [loading, setLoading] = useState(true); // Controle de carregamento
  const [isRegisterFormOpen, setIsRegisterFormOpen] = useState(false); // Modal de registro
  const [deliveryHistory, setDeliveryHistory] = useState([]); // Histórico de entregas
  const [cnpj, setCnpj] = useState(""); // CNPJ do usuário logado
  const { user } = useAuth(); // Usuário logado
  const recuperarConteudoParaPDF = () => document.getElementById('conteudo');
  const [isEditFormOpen, setIsEditFormOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({}); // Dados para o formulário de edição
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  // abre e fecha modal que exibe as ediçoes feitas no colaborador
  const handleOpenHistoryModal = () => {
    setIsHistoryModalOpen(true);
  };
  const handleCloseHistoryModal = () => {
    setIsHistoryModalOpen(false);
  };


  const handleOpenEditForm = () => {
    setEditFormData(employee); // Preenche com os dados atuais do colaborador
    setIsEditFormOpen(true);
  };

  const handleCloseEditForm = () => {
    setIsEditFormOpen(false);
  };

  const handleSaveEditForm = async (e) => {
    e.preventDefault();
    try {
      // Obter os dados atuais do colaborador
      const docRef = doc(db, "collaborators", id);
      const docSnap = await getDoc(docRef);
      const currentData = docSnap.data();

      // Verificar alterações
      const changes = {};
      Object.keys(editFormData).forEach((key) => {
        if (editFormData[key] !== currentData[key]) {
          changes[key] = editFormData[key];
        }
      });

      // Atualizar o colaborador somente se houver mudanças
      if (Object.keys(changes).length > 0) {
        await updateDoc(docRef, changes);
        console.log("Colaborador atualizado com sucesso:", changes);

        // Criar registro no histórico
        const historyRef = collection(db, "collaboratorHistory");
        const historyData = {
          employeeId: id,
          changes: changes,
          timestamp: new Date(),
          editedBy: user.uid,
        };
        await addDoc(historyRef, historyData);
        console.log("Registro de histórico salvo com sucesso no Firestore:", historyData);
      } else {
        console.log("Nenhuma alteração detectada, nenhuma atualização realizada.");
      }

      // Atualizar os dados locais
      await fetchEmployeeData();
      await fetchDeliveryHistory();
      setIsEditFormOpen(false);
    } catch (error) {
      console.error("Erro ao atualizar colaborador ou salvar histórico:", error.message);
    }
  };



  // Gera o pdf da ficha de EPI
  const personalizacao = {
    method: 'open',
    page: {
      // margin is in MM, default is Margin.NONE = 0
      margin: Margin.SMALL,
      // default is 'A4'
      format: 'A4',
      // default is 'portrait'
      orientation: 'portrait',
    }
  }


  // Buscar dados do colaborador
  const fetchEmployeeData = async () => {
    try {
      const docRef = doc(db, "collaborators", id);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        setEmployee({ id: docSnap.id, ...docSnap.data() });
        console.log("Dados do colaborador carregados:", docSnap.data());
      } else {
        console.error("Colaborador não encontrado.");
      }
    } catch (error) {
      console.error("Erro ao buscar dados do colaborador:", error);
    }
  };


  const fetchDeliveryHistory = async () => {
    try {
      // Query para buscar entregas e devoluções de EPIs
      const deliveryQuery = query(
        collection(db, "equipmentDeliveries"),
        where("employeeId", "==", id),
        orderBy("deliveryDate", "desc") // Ordenar pela data de entrega no Firestore
      );

      const deliverySnapshot = await getDocs(deliveryQuery);

      // Mapeia os dados da coleção equipmentDeliveries
      const deliveries = deliverySnapshot.docs.map((doc) => {
        const data = doc.data();

        return {
          id: doc.id,
          equipmentCA: data.equipmentCA || "-", // C.A.
          quantity: data.quantity || "-", // Quantidade
          description: data.description || "-", // Descrição
          deliveryDate: data.deliveryDate
            ? new Date(data.deliveryDate.seconds * 1000)
              .toISOString()
              .split("T")[0]
              .split("-")
              .reverse()
              .join("/")
            : "-", // Data de entrega
          nextReplacement: data.nextReplacement
            ? new Date(data.nextReplacement.seconds * 1000)
              .toISOString()
              .split("T")[0]
              .split("-")
              .reverse()
              .join("/")
            : "-", // Próxima Reposição
          signature: data.signature || null, // Assinatura (URL da imagem ou null)
          returnDate: data.returnDate
            ? new Date(data.returnDate.seconds * 1000)
              .toISOString()
              .split("T")[0]
              .split("-")
              .reverse()
              .join("/")
            : null, // Data de devolução
          deliveryType: data.returnDate ? "devolucao" : "entrega", // Tipo baseado em returnDate

          // Adiciona o campo sortDate para ordenação precisa
          sortDate: data.returnDate
            ? data.returnDate.seconds * 1000 // Usa returnDate se for devolução
            : data.deliveryDate
              ? data.deliveryDate.seconds * 1000 // Usa deliveryDate se for entrega
              : 0, // Valor padrão caso falte ambos
        };
      });

      // Ordena os registros por sortDate (mais recente primeiro)
      deliveries.sort((a, b) => b.sortDate - a.sortDate);

      // Atualiza o estado com os dados formatados
      setDeliveryHistory(deliveries);

      console.log("Histórico de entregas e devoluções (ordenado):", deliveries);
    } catch (error) {
      console.error("Erro ao buscar histórico de entregas e devoluções:", error);
    }
  };








  // Buscar CNPJ do usuário logado
  const fetchCnpj = async () => {
    try {
      if (user?.uid) {
        console.log("Buscando CNPJ para o usuário:", user.email);
        const q = query(collection(db, "users"), where("email", "==", user.email));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const userData = querySnapshot.docs[0].data();
          setCnpj(userData.cnpj || "CNPJ não informado");
          console.log("CNPJ carregado:", userData.cnpj);
        } else {
          setCnpj("CNPJ não encontrado");
          console.warn("Nenhum CNPJ encontrado para o usuário:", user.email);
        }
      } else {
        setCnpj("Usuário não identificado");
        console.warn("Usuário não está definido ainda.");
      }
    } catch (error) {
      setCnpj("Erro ao buscar CNPJ");
      console.error("Erro ao buscar CNPJ:", error);
    }
  };



  // Chame fetchDeliveryHistory no useEffect
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        await fetchEmployeeData();
        await fetchDeliveryHistory();

        if (user?.uid) {
          await fetchCnpj();
        }
      } catch (error) {
        console.error("Erro ao carregar os dados:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, user]);




  const handleOpenRegisterForm = () => {
    setIsRegisterFormOpen(true);
  };

  const handleCloseRegisterForm = () => {
    setIsRegisterFormOpen(false);
  };

  const handleSaveFormData = async (formData) => {
    console.log("Dados do formulário recebidos:", formData);
    await fetchDeliveryHistory();
    setIsRegisterFormOpen(false);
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

      <section className="mt-28">
        <section className="max-w-[1366px] h-screen mx-auto bg-gray- md:bg-white lg:bg-white xl:bg-white">
          {/* Ações */}
          <section className="flex items-center justify-between flex-col sm:flex-row  ">
            <h1 className="ml-2  font-semibold text-[#09090b]">
              Ficha de EPI do colaborador
            </h1>

            <section className="flex items-center  sm:flex">

              {/* <button
                onClick={handleOpenHistoryModal}
                className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
              >
                Histórico de Edições
              </button> */}


              <button
                onClick={handleOpenEditForm}
                className="transition-colors shadow-sm  text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer mr-2 hover:bg-[#ced4da]"
              >
                <span className="font-semibold text-[#09090b]">Editar Colaborador</span>
              </button>


              <button
                onClick={() => generatePDF(recuperarConteudoParaPDF, personalizacao)}
                className="transition-colors shadow-sm  text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer mr-2 hover:bg-[#ced4da]"
              >
                <span className="font-semibold text-[#09090b]">Gerar Ficha</span>
              </button>


              <button
                onClick={handleOpenRegisterForm}
                className="transition-colors shadow-sm  text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer mr-2 hover:bg-[#ced4da]"
              >
                <span className="font-semibold text-[#09090b]">Registrar Entrega</span>
              </button>

            </section>
          </section>

          {/* Área para ser impressa */}
          <section id="conteudo" className=" hidden md:table-cell pb-6">
            <div className="a4-container mt-3 mx-2 border-black border-[1px]">
              <div className="header w-full h-[30px] bg-gray-400 flex items-center justify-center border-black border-b-[1px]">
                <p className="text-sm font-bold text-center align-middle">
                  FICHA DE ENTREGA DE E.P.I - EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL
                </p>
              </div>
              <div className="header w-full h-[30px] flex items-center justify-center border-black border-b-[1px] text-center align-middle">
                <p className="text-sm font-bold text-center align-middle">
                  SETOR DE SEGURANÇA DO TRABALHO TERMO DE COMPROMISSO DE ENTREGA DE E.P.I.
                </p>
              </div>

              {/* Tabela de informações do colaborador */}
              <div className="employee-info w-full h-[30px] border-b border-black flex items-center justify-start text-center align-middle">
                <div className="w-[40%] ml-2 h-full text-sm border-r-[1px] border-black flex items-center text-center align-middle ">
                  Nome:{" "}
                  <span className="ml-2 font-bold text-sm text-center align-middle ">{employee.name}</span>
                </div>
                <div className="w-[20%] h-full ml-2 text-sm border-r-[1px] border-black flex items-center text-center align-middle">
                  Matrícula: <span className="ml-2 font-bold text-center align-middle ">{employee.matricula}</span>
                </div>
                <div className="w-[20%] h-full ml-2 text-sm border-r-[1px] border-black flex items-center text-center align-middle">
                  Status: <span className="ml-2 font-bold text-sm text-center align-middle">{employee.status}</span>
                </div>
                <div className="w-[20%] h-full ml-2 text-sm flex items-center text-center align-middle">
                  Setor: <span className="ml-2 font-bold text-sm text-center align-middle">{employee.setor}</span>
                </div>
              </div>

              <div className="company-info w-full h-[30px] flex items-center border-b border-black text-center align-middle">
                <div className="w-[25%] h-full ml-2 text-sm border-r-[1px] border-black flex items-center text-center align-middle">
                  Função:{" "}
                  <span className="ml-2 font-bold text-sm text-center align-middle">{employee.funcao}</span>
                </div>
                <div className="w-[25%] h-full text-sm ml-2 border-r-[1px] border-black flex items-center text-center align-middle">
                  Admissão:{" "}
                  <span className="ml-2 font-bold text-sm text-center align-middle">
                    {new Date(employee.admissao.seconds * 1000).toLocaleDateString()}
                  </span>
                </div>
                <div className="w-[25%] h-full text-sm ml-2 border-r-[1px] border-black flex items-center text-center align-middle">
                  Empresa:{" "}
                  <span className="ml-2 font-bold text-sm text-center align-middle">
                    {user?.companyName || "Empresa não identificada"}
                  </span>
                </div>
                <div className="w-[50%] h-full text-sm ml-2 flex items-center text-center align-middle">
                  CNPJ:{" "}
                  <span className="ml-2 font-bold text-sm text-center align-middle">
                    {cnpj || "Carregando..."}
                  </span>
                </div>

              </div>

              {/* Informativos da ficha */}
              <section className="info-section max-w-[1366px] h-[230px] px-10 py-10 border-b border-black">
                <h1 className="text-xs font-medium mb-5">Declaro que:</h1>
                <p className="text-xs mb-5 mr-10">
                  1 - Recebi da empresa os equipamentos de proteção individual – EPI abaixo relacionados, comprometendo-me a utilizá-los na execução de minhas tarefas e atividades, zelando pela sua conservação e devolvê-los em caso de desligamento.
                </p>
                <p className="text-xs mb-5">
                  2 - Estou ciente de que o descumprimento das normas implicará em medidas cabíveis, conforme a legislação vigente.
                </p>
                <p className="text-xs">
                  3 - Caso ocorra perda ou dano dos equipamentos, autorizo a dedução dos valores do meu salário, conforme estipulado pela empresa.
                </p>
              </section>

              {/* Histórico de entregas */}
              <div className="delivery-history mt-4 text-center align-middle">
                <h2 className="text-sm font-bold text-center mb-2 ">
                  Histórico de Entregas
                </h2>
                <table className="history-table w-full border-collapse border border-black text-sm text-center align-middle">
                  <thead>
                    <tr>
                      <th className="border border-black px-2 py-1 w-24 text-center align-middle">C.A</th>
                      <th className="border border-black px-2 py-1 w-24 text-center align-middle">Quantidade</th>
                      <th className="border border-black px-2 py-1 w-96 text-center align-middle">Descrição</th>
                      <th className="border border-black px-2 py-1 w-32 text-center align-middle">Data</th>
                      <th className="border border-black px-2 py-1 w-40 text-center align-middle">Próxima Reposição</th>
                      <th className="border border-black px-2 py-1 w-60 text-center align-middle">Assinatura</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deliveryHistory.length > 0 ? (
                      deliveryHistory.map((item) => (
                        <tr key={item.id}>
                          {/* C.A */}
                          <td className="border border-black px-2 py-1 text-center align-middle">
                            {item.equipmentCA}
                          </td>
                          {/* Quantidade */}
                          <td className="border border-black px-2 py-1 text-center align-middle">
                            {item.quantity}
                          </td>
                          {/* Descrição */}
                          <td className="border border-black px-2 py-1 text-center align-middle">
                            {item.description}
                          </td>
                          {/* Data */}
                          <td className="border border-black px-2 py-1 text-center align-middle">
                            {item.deliveryDate} {/* Exibe a data de entrega */}
                            {item.deliveryType === "devolucao" && ( // Se for devolução, exibe a mensagem abaixo
                              <>
                                <br />
                                <span>Devolução</span>
                              </>
                            )}
                          </td>

                          {/* Próxima Reposição */}
                          <td className="border border-black px-2 py-1 text-center align-middle">
                            {item.nextReplacement}
                          </td>
                          {/* Assinatura */}
                          <td className="border border-black px-2 py-1 text-center align-middle">
                            {item.signature ? (
                              <img
                                src={item.signature}
                                alt="Assinatura do Colaborador"
                                className="h-20 w-auto object-contain mx-auto rotate-90"
                              />
                            ) : (
                              "-"
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="text-center py-2">
                          Nenhum histórico encontrado.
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

      {/* Modal para edição */}
      {isEditFormOpen && (
        <EditCollaboratorForm
          isOpen={isEditFormOpen}
          onClose={handleCloseEditForm}
          onSave={handleSaveEditForm}
          formData={editFormData}
          setFormData={setEditFormData}
        />
      )}

      {/* abri modal historico colaborador */}
      {isHistoryModalOpen && (
  <CollaboratorHistoryTable
    isOpen={isHistoryModalOpen} // Passa o estado de abertura
    employeeId={id} // Passa o ID do colaborador
    onClose={handleCloseHistoryModal} // Função para fechar o modal
  />
)}


    </>
  );
};

export default EmployeesEpiHistory;
