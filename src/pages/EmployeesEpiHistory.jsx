import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useUnit } from "../context/UnitContext";
import { getEmployeeById, updateEmployee } from "../services/employee.service";
import { getEmployeeDeliveries } from "../services/epi.service";
import enhancedSignatureService from "../services/enhancedSignatureService";
import employeeEventService from "../services/employeeEvent.service";
import { toast } from "sonner";

import generatePDF, { Margin } from 'react-to-pdf';

// ShadCN UI Components
import { Button } from "@/components/ui/button";

// Components
import RegisterEpiDeliveryForm from "../components/RegisterEpiDeliveryForm";
import EditCollaboratorForm from "../components/EditCollaboratorForm";
import CollaboratorHistoryTable from "../components/CollaboratorHistoryTable";

// Icons
import { FileText, Edit, Download, FileSignature } from "lucide-react";


const EmployeesEpiHistory = () => {
  const { id } = useParams(); // Captura o parâmetro da URL
  const [employee, setEmployee] = useState(null); // Dados do colaborador
  const [loading, setLoading] = useState(true); // Controle de carregamento
  const [isRegisterFormOpen, setIsRegisterFormOpen] = useState(false); // Modal de registro
  const [deliveryHistory, setDeliveryHistory] = useState([]); // Histórico de entregas
  const [employeeEvents, setEmployeeEvents] = useState([]); // Eventos do colaborador
  const { user } = useAuth(); // Usuário logado
  const { selectedUnit } = useUnit(); // Unidade selecionada
  const recuperarConteudoParaPDF = () => document.getElementById('conteudo');
  const [isEditFormOpen, setIsEditFormOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({}); // Dados para o formulário de edição
  const [originalEmployeeData, setOriginalEmployeeData] = useState({}); // Dados originais para comparação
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
    setOriginalEmployeeData(employee); // Salva os dados originais para comparação
    setIsEditFormOpen(true);
  };

  const handleCloseEditForm = async () => {
    setIsEditFormOpen(false);

    // Recarregar dados para mostrar eventos atualizados
    await fetchEmployeeEvents();
    await fetchDeliveryHistory();
  };

  const handleSaveEditForm = async (e) => {
    e.preventDefault();
    try {
      // Preparar dados para atualização
      const updateData = {
        name: editFormData.name,
        matricula: editFormData.matricula,
        status: editFormData.status,
        setor: editFormData.setor,
        functionId: editFormData.functionId,
        email: editFormData.email,
        admissao: editFormData.admissao,
      };

      // Atualizar o colaborador usando a API
      await updateEmployee(id, updateData);
      console.log("Colaborador atualizado com sucesso:", updateData);

      // Atualizar os dados locais
      await fetchEmployeeData();
      await fetchDeliveryHistory();
      setIsEditFormOpen(false);
    } catch (error) {
      console.error("Erro ao atualizar colaborador:", error);
      toast.error("Erro ao atualizar colaborador. Tente novamente.");
    }
  };

  // Função para fazer download do histórico de assinaturas do funcionário
  const handleDownloadEmployeeReport = async () => {
    try {
      console.log(`📊 Iniciando download do histórico de assinaturas para: ${employee.name}`);
      await enhancedSignatureService.downloadEmployeeReport(employee.id);
    } catch (error) {
      console.error('❌ Erro ao fazer download do histórico de assinaturas:', error);
      toast.error('Erro ao fazer download do histórico de assinaturas. Tente novamente.');
    }
  };



  // Função para gerar PDF ocultando colunas específicas
  const generatePDFWithHiddenColumns = () => {
    // Seleciona todos os elementos com a classe hide-on-print
    const elementsToHide = document.querySelectorAll('.hide-on-print');

    // Oculta os elementos
    elementsToHide.forEach(element => {
      element.style.display = 'none';
    });

    // Gera o PDF
    generatePDF(recuperarConteudoParaPDF, personalizacao);

    // Restaura a visibilidade dos elementos após um pequeno delay
    setTimeout(() => {
      elementsToHide.forEach(element => {
        element.style.display = '';
      });
    }, 1000);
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
      const employeeData = await getEmployeeById(id);
      setEmployee(employeeData);
      console.log("Dados do colaborador carregados:", employeeData);
    } catch (error) {
      console.error("Erro ao buscar dados do colaborador:", error);
    }
  };


  const fetchDeliveryHistory = async () => {
    try {
      // Buscar entregas e devoluções de EPIs usando a API
      const deliveriesData = await getEmployeeDeliveries(id);

      // Mapeia os dados da API com os novos campos
      const deliveries = deliveriesData.map((data) => {
        return {
          id: data.id,
          // 1. C.A.
          equipmentCA: data.Equipment?.ca || "-",
          // 2. Descrição do EPI
          description: data.Equipment?.description || "-",
          // 3. Tipo de Proteção (NOVO)
          protectionType: data.Equipment?.protectionType || "Não especificado",
          // 4. Qtd
          quantity: data.quantity || "-",
          // 5. Data Entrega
          deliveryDate: data.deliveryDate
            ? new Date(data.deliveryDate)
              .toISOString()
              .split("T")[0]
              .split("-")
              .reverse()
              .join("/")
            : "-",
          // 6. Data Devolução
          returnDate: data.returnDate
            ? new Date(data.returnDate)
              .toISOString()
              .split("T")[0]
              .split("-")
              .reverse()
              .join("/")
            : null,
          // 7. Próxima Reposição
          nextReplacement: data.nextReplacement
            ? new Date(data.nextReplacement)
              .toISOString()
              .split("T")[0]
              .split("-")
              .reverse()
              .join("/")
            : "-",
          // 8. Assinatura do Colaborador
          signature: data.signature || null,
          // 8.1. Informações de assinatura avançada
          signatureType: data.signatureType || 'traditional', // 'traditional' ou 'advanced'
          enhancedSignatureId: data.enhancedSignatureId || null,
          signatureConfidenceScore: data.signatureConfidenceScore || null,

          // Campos auxiliares
          deliveryType: data.returnDate ? "devolucao" : "entrega",
          createdAt: data.createdAt,
          sortDate: data.createdAt
            ? new Date(data.createdAt).getTime()
            : data.deliveryDate
              ? new Date(data.deliveryDate).getTime()
              : 0,
        };
      });

      // Ordena os registros por sortDate (mais recente primeiro)
      // Como o backend já ordena por createdAt DESC, mantemos essa ordem
      deliveries.sort((a, b) => b.sortDate - a.sortDate);

      // Atualiza o estado com os dados formatados
      setDeliveryHistory(deliveries);

      console.log("Histórico de entregas e devoluções (ordenado por createdAt):", deliveries);
      console.log("Ordem dos registros (mais recente primeiro):",
        deliveries.map(d => ({
          id: d.id,
          createdAt: d.createdAt,
          deliveryDate: d.deliveryDate,
          deliveryType: d.deliveryType,
          description: d.description
        }))
      );
    } catch (error) {
      console.error("Erro ao buscar histórico de entregas e devoluções:", error);
    }
  };

  // Função para buscar eventos do colaborador
  const fetchEmployeeEvents = async () => {
    try {
      const response = await employeeEventService.getEmployeeEvents(id);
      setEmployeeEvents(response.data || []);
      console.log("Eventos do colaborador carregados:", response.data);
    } catch (error) {
      console.error("Erro ao buscar eventos do colaborador:", error);
      // Não mostrar toast de erro para eventos, pois é funcionalidade nova
    }
  };












  // Chame fetchDeliveryHistory no useEffect
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        await fetchEmployeeData();
        await fetchDeliveryHistory();
        await fetchEmployeeEvents();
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

    // Recarrega o histórico para garantir que o novo registro apareça no topo
    await fetchDeliveryHistory();
    await fetchEmployeeEvents();

    // Fecha o formulário
    setIsRegisterFormOpen(false);

    console.log("Histórico atualizado após salvar novo registro");
  };

  // Função para combinar eventos e entregas para exibição na tabela
  const getCombinedHistoryForTable = () => {
    const combined = [];

    // Adicionar entregas/devoluções
    deliveryHistory.forEach(item => {
      combined.push({
        type: 'delivery',
        date: new Date(item.createdAt),
        data: item
      });
    });

    // Adicionar eventos
    employeeEvents.forEach(event => {
      combined.push({
        type: 'event',
        date: new Date(event.eventDate),
        data: event
      });
    });

    // Ordenar por data (mais recente primeiro)
    combined.sort((a, b) => b.date - a.date);

    return combined;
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
      <section className="mt-8">
        {/* Container centralizado para toda a página - MESMA LARGURA DA FICHA */}
        <div className="flex justify-center pb-6">
          <div className="max-w-6xl w-full px-4 sm:px-6 lg:px-8">

            {/* CARDS DE ESTATÍSTICAS - FORA DA ÁREA DE IMPRESSÃO */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-blue-50 border border-blue-200 p-4 rounded">
                <h4 className="font-semibold text-blue-800">Total de Entregas</h4>
                <p className="text-2xl font-bold text-blue-600">
                  {deliveryHistory.filter(item => item.deliveryType === "entrega").length}
                </p>
              </div>
              <div className="bg-green-50 border border-green-200 p-4 rounded">
                <h4 className="font-semibold text-green-800">Total de Devoluções</h4>
                <p className="text-2xl font-bold text-green-600">
                  {deliveryHistory.filter(item => item.deliveryType === "devolucao").length}
                </p>
              </div>
            </div>

            {/* Ações */}
            <section className="flex items-center justify-between flex-col sm:flex-row mb-6">
              <h1 className="font-semibold text-[#09090b]">
                Ficha de EPI do colaborador
              </h1>

              <section className="flex items-center gap-2 mt-4 sm:mt-0">
                <Button
                  variant="outline"
                  onClick={handleOpenEditForm}
                  className="flex items-center space-x-2"
                >
                  <Edit className="h-4 w-4" />
                  <span>Editar Colaborador</span>
                </Button>

                <Button
                  variant="outline"
                  onClick={generatePDFWithHiddenColumns}
                  className="flex items-center space-x-2"
                >
                  <Download className="h-4 w-4" />
                  <span>Gerar Ficha</span>
                </Button>

                <Button
                  variant="outline"
                  onClick={handleDownloadEmployeeReport}
                  className="flex items-center space-x-2"
                  title="Download histórico de assinaturas"
                >
                  <FileText className="h-4 w-4" />
                  <span>Histórico de Assinaturas</span>
                </Button>

                <Button
                  onClick={handleOpenRegisterForm}
                  className="flex items-center space-x-2"
                >
                  <FileSignature className="h-4 w-4" />
                  <span>Registrar Entrega</span>
                </Button>
              </section>
            </section>

            {/* Área para ser impressa - Centralizada */}
            <section id="conteudo" className="pb-6">
              <div className="a4-container bg-white w-full" style={{ minHeight: '100vh', padding: '2rem', fontFamily: 'Arial, sans-serif', boxShadow: '0 0 10px rgba(0,0,0,0.1)' }}>

              {/* CABEÇALHO PRINCIPAL */}
              <div className="text-center mb-6">
                <h1 className="text-xl font-bold  mb-2">
                  FICHA DE ENTREGA DE E.P.I. - EQUIPAMENTO DE PROTEÇÃO INDIVIDUAL 
                </h1>
                <p className="text-base text-gray-600">
                  SETOR SEGURNAÇA DO TRABALHO TERMO DE COMPROMISSO DE ENTREGA DE E.P.I. 
                </p>
              </div>

              {/* INFORMAÇÕES DA UNIDADE */}
              <div className="border border-gray-300 p-4 mb-6 bg-gray-50">
                <div className="text-center">
                  <h2 className="text-lg font-semibold text-gray-800">
                    {selectedUnit?.name || "Nome da Unidade"}
                  </h2>
                  <h3 className="text-sm text-gray-600 mb-2">
                    CNPJ: {selectedUnit?.cnpj || "00.000.000/0000-00"}
                  </h3>
                  {selectedUnit?.address && (
                    <p className="text-sm text-gray-600 mb-1">
                      Endereço: {selectedUnit.address}
                    </p>
                  )}
                  {selectedUnit?.phone && (
                    <p className="text-sm text-gray-600 mb-1">
                      Telefone: {selectedUnit.phone}
                    </p>
                  )}
                  {selectedUnit?.email && (
                    <p className="text-sm text-gray-600 mb-1">
                      Email: {selectedUnit.email}
                    </p>
                  )}
                  {selectedUnit?.isMainUnit !== undefined && (
                    <p className="text-xs text-gray-500 mt-2">
                      {selectedUnit.isMainUnit ? "Matriz" : "Filial"}
                    </p>
                  )}
                </div>
              </div>

              {/* DADOS DO FUNCIONÁRIO */}
              <div className="border border-gray-300 mb-6">
                <h3 className="bg-gray-200 p-3 text-lg font-semibold text-gray-800 border-b border-gray-300">
                  DADOS DO FUNCIONÁRIO
                </h3>
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="font-medium text-gray-700">Nome: </span>
                      <span className="text-gray-900">{employee.name}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Matrícula: </span>
                      <span className="text-gray-900">{employee.matricula}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="font-medium text-gray-700">Setor: </span>
                      <span className="text-gray-900">{employee.setor}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Status: </span>
                      <span className="text-gray-900">{employee.status}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="font-medium text-gray-700">Função: </span>
                      {employee.function ? (
                        <div className="inline-flex items-center gap-2">
                          <span className="text-gray-900 font-medium">{employee.function.name}</span>
                          {employee.function.riskLevel && (
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              employee.function.riskLevel === 'alto' ? 'bg-red-100 text-red-700' :
                              employee.function.riskLevel === 'médio' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-green-100 text-green-700'
                            }`}>
                              {employee.function.riskLevel}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-500 italic">
                          {employee.funcao || 'Sem função definida'}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Data de Admissão: </span>
                      <span className="text-gray-900">
                        {employee.admissao ? new Date(employee.admissao).toLocaleDateString('pt-BR') : '-'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>



              {/* HISTÓRICO DE EPIs */}
              <div className="border border-gray-300 mb-6">
                <h3 className="bg-gray-200 p-3 text-lg font-semibold text-gray-800 border-b border-gray-300">
                  HISTÓRICO DE EPIs
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border border-gray-300 px-3 py-2 text-center font-medium text-gray-700">C.A.</th>
                        <th className="border border-gray-300 px-3 py-2 text-left font-medium text-gray-700">Descrição do EPI</th>
                        <th className="border border-gray-300 px-3 py-2 text-left font-medium text-gray-700">Tipo de Proteção</th>
                        <th className="border border-gray-300 px-3 py-2 text-center font-medium text-gray-700">Qtd</th>
                        <th className="border border-gray-300 px-3 py-2 text-center font-medium text-gray-700">Data Entrega</th>
                        <th className="border border-gray-300 px-3 py-2 text-center font-medium text-gray-700">Data Devolução</th>
                        <th className="border border-gray-300 px-3 py-2 text-center font-medium text-gray-700 hide-on-print">Próxima Reposição</th>
                        <th className="border border-gray-300 px-3 py-2 text-center font-medium text-gray-700">Assinatura do Colaborador</th>
                      </tr>
                    </thead>
                  <tbody>
                    {getCombinedHistoryForTable().length > 0 ? (
                      getCombinedHistoryForTable().map((item, index) => {
                        if (item.type === 'event') {
                          // Renderizar linha de evento
                          const event = item.data;
                          const eventTypeLabels = {
                            function_change: 'Mudança de Função',
                            sector_change: 'Mudança de Setor',
                            status_change: 'Mudança de Status',
                            unit_transfer: 'Transferência de Unidade'
                          };

                          return (
                            <tr key={`event-${event.id}-${index}`} className="bg-blue-50 border-l-4 border-l-blue-500">
                              <td colSpan="8" className="border border-gray-300 px-3 py-3">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <div className="font-semibold text-blue-700 text-sm">
                                      📋 {eventTypeLabels[event.eventType] || 'Evento'}
                                    </div>
                                    <div className="text-sm text-gray-600 mt-1">
                                      <strong>De:</strong> {event.previousValue} → <strong>Para:</strong> {event.newValue}
                                    </div>
                                    <div className="text-sm text-gray-600">
                                      <strong>Motivo:</strong> {event.reason}
                                    </div>
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {new Date(event.eventDate).toLocaleDateString('pt-BR')} às {new Date(event.eventDate).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        } else {
                          // Renderizar linha de EPI
                          const delivery = item.data;
                          return (
                            <tr key={`delivery-${delivery.id}-${index}`} className="hover:bg-gray-50">
                              {/* 1. C.A. */}
                              <td className="border border-gray-300 px-3 py-2 text-center">
                                {delivery.equipmentCA || '-'}
                              </td>

                              {/* 2. Descrição do EPI */}
                              <td className="border border-gray-300 px-3 py-2">
                                {delivery.description || '-'}
                              </td>

                              {/* 3. Tipo de Proteção */}
                              <td className="border border-gray-300 px-3 py-2">
                                {delivery.protectionType || 'Não especificado'}
                              </td>

                              {/* 4. Qtd */}
                              <td className="border border-gray-300 px-3 py-2 text-center">
                                {delivery.quantity || '-'}
                              </td>

                              {/* 5. Data Entrega */}
                              <td className="border border-gray-300 px-3 py-2 text-center">
                                {delivery.deliveryType === "entrega" ? delivery.deliveryDate : '-'}
                              </td>

                              {/* 6. Data Devolução */}
                              <td className="border border-gray-300 px-3 py-2 text-center">
                                {delivery.deliveryType === "devolucao" ? delivery.deliveryDate : (delivery.returnDate || '-')}
                              </td>

                              {/* 7. Próxima Reposição */}
                              <td className="border border-gray-300 px-3 py-2 text-center hide-on-print">
                                {delivery.nextReplacement || '-'}
                              </td>

                              {/* 8. Assinatura do Colaborador */}
                              <td className="border border-gray-300 px-3 py-2 text-center">
                                {delivery.signature ? (
                                  delivery.signature.startsWith('CONF-') ? (
                                    <div className="text-center">
                                      <div className="flex items-center justify-center space-x-1 text-green-600">
                                        <span className="text-sm font-mono">{delivery.signature}</span>
                                      </div>
                                      <div className="text-xs text-gray-500 mt-1">Confirmação Digital</div>
                                    </div>
                                  ) : (
                                    <img
                                      src={delivery.signature}
                                      alt="Assinatura do Colaborador"
                                      className="h-16 w-auto object-contain mx-auto"
                                      style={{
                                        transform: 'rotate(deg)',
                                        transformOrigin: 'center center',
                                        display: 'block'
                                      }}
                                    />
                                  )
                                ) : (
                                  <div className="text-center text-orange-600">
                                    <span className="text-sm">Aguardando confirmação</span>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        }
                      })
                    ) : (
                      <tr>
                        <td colSpan="8" className="border border-gray-300 px-3 py-4 text-center text-gray-500">
                          Nenhum histórico encontrado.
                        </td>
                      </tr>
                    )}
                  </tbody>
                  </table>
                </div>
              </div>

              {/* Cards de estatísticas removidos daqui - movidos para fora da área de impressão */}

            </div>
          </section>
          </div>
        </div>
      </section>

      


      {/* Modal do formulário */}
      {isRegisterFormOpen && (
        <RegisterEpiDeliveryForm
          onClose={handleCloseRegisterForm}
          onSave={handleSaveFormData}
          employeeId={employee.id} // Passando o ID do colaborador
          registeredBy={user.id} // Passando o ID do usuário logado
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
          originalData={originalEmployeeData}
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
