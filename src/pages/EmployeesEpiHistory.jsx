import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useUnit } from "../context/UnitContext";
import { getEmployeeById, updateEmployee } from "../services/employee.service";
import { getEmployeeDeliveries } from "../services/epi.service";

import employeeEventService from "../services/employeeEvent.service";
import { toast } from "sonner";

import api from "../services/api";

// ShadCN UI Components
import { Button } from "@/components/ui/button";

// Components
import RegisterEpiDeliveryForm from "../components/RegisterEpiDeliveryForm";
import EditCollaboratorForm from "../components/EditCollaboratorForm";
import CollaboratorHistoryTable from "../components/CollaboratorHistoryTable";

// Icons
import { FileText, Edit, Download, Plus } from "lucide-react";


const EmployeesEpiHistory = () => {
  const { id } = useParams(); // Captura o parâmetro da URL
  const [employee, setEmployee] = useState(null); // Dados do colaborador
  const [loading, setLoading] = useState(true); // Controle de carregamento
  const [isRegisterFormOpen, setIsRegisterFormOpen] = useState(false); // Modal de registro
  const [deliveryHistory, setDeliveryHistory] = useState([]); // Histórico de entregas
  const [employeeEvents, setEmployeeEvents] = useState([]); // Eventos do colaborador
  const { user } = useAuth(); // Usuário logado
  const { selectedUnit } = useUnit(); // Unidade selecionada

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





  // Estado específico para geração de PDF
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);

  // Função para gerar PDF via backend (funciona em todos os dispositivos)
  const generateEPIFormPDF = async () => {
    try {
      setIsGeneratingPDF(true);
      console.log(`📄 Gerando PDF da ficha de EPI para funcionário: ${id}`);

      // Fazer requisição para o endpoint backend
      const response = await api.get(`/epis/delivery/employee/${id}/generate-pdf`, {
        responseType: 'blob', // Importante para receber o PDF como blob
      });

      // Verificar se a resposta é válida
      console.log('📊 Resposta recebida:', {
        size: response.data.size || response.data.length,
        type: response.headers['content-type'],
        status: response.status
      });

      // Criar blob com tipo específico
      const blob = new Blob([response.data], {
        type: 'application/pdf'
      });

      console.log('📄 Blob criado:', {
        size: blob.size,
        type: blob.type
      });

      // Verificar se o blob não está vazio
      if (blob.size === 0) {
        throw new Error('PDF recebido está vazio');
      }

      // Método alternativo para download
      if (window.navigator && window.navigator.msSaveOrOpenBlob) {
        // Internet Explorer
        window.navigator.msSaveOrOpenBlob(blob, `ficha_epi_${employee?.matricula || 'funcionario'}_${Date.now()}.pdf`);
      } else {
        // Outros navegadores
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `ficha_epi_${employee?.matricula || 'funcionario'}_${Date.now()}.pdf`;
        link.style.display = 'none';

        // Adicionar ao DOM, clicar e remover
        document.body.appendChild(link);
        link.click();

        // Aguardar um pouco antes de limpar
        setTimeout(() => {
          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        }, 100);
      }

      toast.success('Ficha de EPI gerada com sucesso!');
      console.log('✅ PDF da ficha gerado e baixado com sucesso');

    } catch (error) {
      console.error('❌ Erro ao gerar PDF da ficha de EPI:', error);

      if (error.response?.status === 404) {
        toast.error('Funcionário não encontrado.');
      } else if (error.response?.status === 403) {
        toast.error('Você não tem permissão para gerar esta ficha.');
      } else {
        toast.error('Erro ao gerar ficha de EPI. Tente novamente.');
      }
    } finally {
      setIsGeneratingPDF(false);
    }
  };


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
    <div className="space-y-6">
      {/* CARDS DE ESTATÍSTICAS - Mobile Optimized */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:gap-4">
        <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg shadow-sm">
          <h4 className="font-semibold text-blue-800 text-sm lg:text-base">Total de Entregas</h4>
          <p className="text-xl lg:text-2xl font-bold text-blue-600">
            {deliveryHistory.filter(item => item.deliveryType === "entrega").length}
          </p>
        </div>
        <div className="bg-green-50 border border-green-200 p-4 rounded-lg shadow-sm">
          <h4 className="font-semibold text-green-800 text-sm lg:text-base">Total de Devoluções</h4>
          <p className="text-xl lg:text-2xl font-bold text-green-600">
            {deliveryHistory.filter(item => item.deliveryType === "devolucao").length}
          </p>
        </div>
      </div>

      {/* Header - Mobile Optimized */}
      <div className="space-y-4 lg:space-y-0">
        <div className="flex flex-col space-y-3 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="text-lg lg:text-xl font-semibold text-[#09090b]">
            Ficha de EPI do colaborador
          </h1>

          {/* Action Buttons - Mobile Stack */}
          <div className="flex flex-col space-y-2 lg:flex-row lg:items-center lg:space-y-0 lg:space-x-2">
            <Button
              variant="outline"
              onClick={handleOpenEditForm}
              className="w-full lg:w-auto flex items-center justify-center space-x-2"
            >
              <Edit className="h-4 w-4" />
              <span>Editar Colaborador</span>
            </Button>

            <Button
              variant="outline"
              onClick={generateEPIFormPDF}
              disabled={isGeneratingPDF}
              className="w-full lg:w-auto flex items-center justify-center space-x-2"
            >
              <Download className="h-4 w-4" />
              <span>{isGeneratingPDF ? 'Gerando...' : 'Gerar Ficha'}</span>
            </Button>

            <Button
              onClick={handleOpenRegisterForm}
              className="w-full lg:w-auto flex items-center justify-center space-x-2"
            >
              <Plus className="h-4 w-4" />
              <span>Registrar Entrega</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Container para área de impressão */}
      <section className="mt-8">
        <div className="flex justify-center pb-6">
          <div className="max-w-6xl w-full px-4 sm:px-6 lg:px-8">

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
              <div className="border border-gray-300 mb-6">
                <h3 className="bg-gray-200 p-3 text-lg font-semibold text-gray-800 border-b border-gray-300 text-center">
                  {selectedUnit?.name || "Nome da Unidade"}
                </h3>
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <span className="font-medium text-gray-700">CNPJ: </span>
                      <span className="text-gray-900 text-sm">{selectedUnit?.cnpj || "00.000.000/0000-00"}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Tipo: </span>
                      <span className="text-gray-900 text-sm">{selectedUnit?.isMainUnit ? "Matriz" : "Filial"}</span>
                    </div>
                  </div>
                  {(selectedUnit?.address || selectedUnit?.phone) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {selectedUnit?.address && (
                        <div>
                          <span className="font-medium text-gray-700">Endereço: </span>
                          <span className="text-gray-900 text-sm">{selectedUnit.address}</span>
                        </div>
                      )}
                      {selectedUnit?.phone && (
                        <div>
                          <span className="font-medium text-gray-700">Telefone: </span>
                          <span className="text-gray-900 text-sm">{selectedUnit.phone}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {selectedUnit?.email && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <span className="font-medium text-gray-700">Email: </span>
                        <span className="text-gray-900 text-sm">{selectedUnit.email}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* DADOS DO FUNCIONÁRIO */}
              <div className="border border-gray-300 mb-6">
                <h3 className="bg-gray-200 p-3 text-lg font-semibold text-gray-800 border-b border-gray-300">
                  DADOS DO COLABORADOR
                </h3>
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <span className="font-medium text-gray-700">Nome: </span>
                      <span className="text-gray-900 text-sm">{employee.name}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Matrícula: </span>
                      <span className="text-gray-900 text-sm font-mono">{employee.matricula}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <span className="font-medium text-gray-700">Setor: </span>
                      <span className="text-gray-900 text-sm">{employee.setor}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Status: </span>
                      <span className="text-gray-900 text-sm">{employee.status}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <span className="font-medium text-gray-700">Função: </span>
                      {employee.function ? (
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <span className="text-gray-900 font-medium text-sm">{employee.function.name}</span>
                          {employee.function.riskLevel && (
                            <span className={`px-2 py-1 rounded-full text-xs font-medium w-fit ${
                              employee.function.riskLevel === 'alto' ? 'bg-red-100 text-red-700' :
                              employee.function.riskLevel === 'médio' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-green-100 text-green-700'
                            }`}>
                              {employee.function.riskLevel}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-500 italic text-sm">
                          {employee.funcao || 'Sem função definida'}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Data de Admissão: </span>
                      <span className="text-gray-900 text-sm font-mono">
                        {employee.admissao ? new Date(employee.admissao).toLocaleDateString('pt-BR') : '-'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>



              {/* HISTÓRICO DE EPIs - Desktop Table */}
              <div className="border border-gray-300 mb-6 hidden lg:block">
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

              {/* HISTÓRICO DE EPIs - Mobile Cards */}
              <div className="lg:hidden mb-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4 p-3 bg-gray-200 rounded-t-lg">
                  HISTÓRICO DE EPIs
                </h3>
                <div className="space-y-3">
                  {getCombinedHistoryForTable().length > 0 ? (
                    getCombinedHistoryForTable().map((item, index) => {
                      if (item.type === 'event') {
                        // Card de Evento
                        const event = item.data;
                        const eventTypeLabels = {
                          function_change: 'Mudança de Função',
                          sector_change: 'Mudança de Setor',
                          status_change: 'Mudança de Status',
                          unit_transfer: 'Transferência de Unidade'
                        };

                        return (
                          <div key={`event-${event.id}-${index}`} className="bg-blue-50 border-l-4 border-l-blue-500 p-4 rounded-lg shadow-sm">
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <h4 className="font-semibold text-blue-700 text-sm">
                                  📋 {eventTypeLabels[event.eventType] || 'Evento'}
                                </h4>
                                <span className="text-xs text-gray-500">
                                  {new Date(event.eventDate).toLocaleDateString('pt-BR')}
                                </span>
                              </div>
                              <div className="text-sm text-gray-600">
                                <p><strong>De:</strong> {event.previousValue}</p>
                                <p><strong>Para:</strong> {event.newValue}</p>
                                <p><strong>Motivo:</strong> {event.reason}</p>
                              </div>
                            </div>
                          </div>
                        );
                      } else {
                        // Card de EPI
                        const delivery = item.data;
                        return (
                          <div key={`delivery-${delivery.id}-${index}`} className="bg-white border border-gray-200 p-4 rounded-lg shadow-sm">
                            <div className="space-y-3">
                              {/* Header com C.A. e Descrição */}
                              <div className="border-b pb-2">
                                <h4 className="font-semibold text-gray-800 text-sm">
                                  {delivery.description || 'EPI não informado'}
                                </h4>
                                <p className="text-xs text-gray-500 font-mono">
                                  C.A.: {delivery.equipmentCA || '-'}
                                </p>
                              </div>

                              {/* Detalhes em Grid */}
                              <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                  <p className="text-gray-500 text-xs uppercase tracking-wide">Tipo de Proteção</p>
                                  <p className="font-medium">{delivery.protectionType || 'Não especificado'}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500 text-xs uppercase tracking-wide">Quantidade</p>
                                  <p className="font-medium">{delivery.quantity || '-'}</p>
                                </div>
                                <div>
                                  <p className="text-gray-500 text-xs uppercase tracking-wide">Data Entrega</p>
                                  <p className="font-medium font-mono">
                                    {delivery.deliveryType === "entrega" ? delivery.deliveryDate : '-'}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-gray-500 text-xs uppercase tracking-wide">Data Devolução</p>
                                  <p className="font-medium font-mono">
                                    {delivery.deliveryType === "devolucao" ? delivery.deliveryDate : (delivery.returnDate || '-')}
                                  </p>
                                </div>
                              </div>

                              {/* Próxima Reposição */}
                              <div>
                                <p className="text-gray-500 text-xs uppercase tracking-wide">Próxima Reposição</p>
                                <p className="font-medium font-mono">{delivery.nextReplacement || '-'}</p>
                              </div>

                              {/* Assinatura */}
                              <div className="pt-3 border-t">
                                <p className="text-gray-500 text-xs uppercase tracking-wide mb-2">Assinatura do Colaborador</p>
                                {delivery.signature ? (
                                  delivery.signature.startsWith('CONF-') ? (
                                    <div className="text-center bg-green-50 p-2 rounded">
                                      <div className="flex items-center justify-center space-x-1 text-green-600">
                                        <span className="text-sm font-mono">{delivery.signature}</span>
                                      </div>
                                      <div className="text-xs text-gray-500 mt-1">Confirmação Digital</div>
                                    </div>
                                  ) : (
                                    <div className="text-center bg-gray-50 p-2 rounded">
                                      <img
                                        src={delivery.signature}
                                        alt="Assinatura do Colaborador"
                                        className="h-16 w-auto object-contain mx-auto"
                                      />
                                    </div>
                                  )
                                ) : (
                                  <div className="text-center bg-orange-50 p-2 rounded">
                                    <span className="text-sm text-orange-600">Aguardando confirmação</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      }
                    })
                  ) : (
                    <div className="bg-gray-50 p-8 rounded-lg text-center">
                      <p className="text-gray-500">Nenhum histórico encontrado.</p>
                    </div>
                  )}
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

    </div>
  );
};

export default EmployeesEpiHistory;
