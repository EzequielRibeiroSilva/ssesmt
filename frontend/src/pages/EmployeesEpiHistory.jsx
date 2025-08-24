import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useUnit } from "../context/UnitContext";
import { getEmployeeById, updateEmployee } from "../services/employee.service";
import { getEmployeeDeliveries } from "../services/epi.service";

import employeeEventService from "../services/employeeEvent.service";
import { toast } from "sonner";

import api from "../services/api";

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

// Components
import RegisterEpiDeliveryForm from "../components/RegisterEpiDeliveryForm";
import EditCollaboratorForm from "../components/EditCollaboratorForm";
import CollaboratorHistoryTable from "../components/CollaboratorHistoryTable";
import EPIFormTemplate from "../components/EPIFormTemplate";
import EPIFormPreview from "../components/EPIFormPreview";

// Icons
import { FileText, Edit, Download, Plus, Eye, User, TrendingUp, TrendingDown, X, Stethoscope } from "lucide-react";


const EmployeesEpiHistory = () => {
  const { id } = useParams(); // Captura o parâmetro da URL
  const navigate = useNavigate(); // Hook para navegação
  const [employee, setEmployee] = useState(null); // Dados do colaborador
  const [loading, setLoading] = useState(true); // Controle de carregamento
  const [isRegisterFormOpen, setIsRegisterFormOpen] = useState(false); // Modal de registro
  const [deliveryHistory, setDeliveryHistory] = useState([]); // Histórico de entregas
  const [filteredDeliveryHistory, setFilteredDeliveryHistory] = useState([]); // Histórico filtrado
  const [searchTerm, setSearchTerm] = useState(''); // Termo de busca
  const [employeeEvents, setEmployeeEvents] = useState([]); // Eventos do colaborador
  const [fichaConfirmation, setFichaConfirmation] = useState(null); // Status de confirmação da ficha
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

  // Função para navegar para a página de ASOs
  const handleViewAsos = () => {
    navigate(`/employees-aso/${id}`);
  };


  const handleOpenEditForm = () => {
    // DEBUG: Verificar estrutura dos dados do colaborador
    console.log("🔍 DADOS COMPLETOS DO COLABORADOR:", employee);
    console.log("🔍 functionId:", employee?.functionId);
    console.log("🔍 function object:", employee?.function);
    console.log("🔍 sectorId:", employee?.sectorId);
    console.log("🔍 sector object:", employee?.sector);

    setEditFormData(employee); // Preenche com os dados atuais do colaborador
    setOriginalEmployeeData({...employee}); // CORREÇÃO: Cópia profunda dos dados originais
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
        cpf: editFormData.cpf,
        status: editFormData.status,
        setor: editFormData.setor,
        sectorId: editFormData.sectorId,
        functionId: editFormData.functionId,
        email: editFormData.email,
        admissao: editFormData.admissao,
        phone: editFormData.phone, // ✅ CORREÇÃO: Campo WhatsApp adicionado
        isPcd: editFormData.isPcd, // ✅ CORREÇÃO: Campo PCD adicionado
      };

      // Atualizar o colaborador usando a API
      await updateEmployee(id, updateData);
      console.log("Colaborador atualizado com sucesso:", updateData);

      // Mostrar mensagem de sucesso
      toast.success("Colaborador atualizado com sucesso!");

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
  const [showPreview, setShowPreview] = useState(false);

  // Função para gerar PDF via backend (funciona em todos os dispositivos)
  const generateEPIFormPDF = async () => {
    try {
      setIsGeneratingPDF(true);
      console.log(`📄 Gerando PDF da ficha de EPI para funcionário: ${id}`);

      // Fazer requisição para o endpoint backend (usando PDFKit que é mais confiável)
      const response = await api.get(`/epis/delivery/employee/${id}/generate-pdf-simple`, {
        responseType: 'blob', // Importante para receber o PDF como blob
        timeout: 30000, // 30 segundos de timeout
      });

      // Verificar se a resposta é válida
      console.log('📊 Resposta recebida:', {
        size: response.data.size || response.data.length,
        type: response.headers['content-type'],
        status: response.status,
        headers: response.headers
      });

      // Verificar se realmente recebemos um PDF
      const contentType = response.headers['content-type'];
      if (!contentType || !contentType.includes('application/pdf')) {
        console.error('❌ Resposta não é um PDF válido:', contentType);
        throw new Error('Resposta do servidor não é um PDF válido');
      }

      // Verificar se os dados não estão vazios
      if (!response.data || response.data.size === 0) {
        console.error('❌ Dados do PDF estão vazios');
        throw new Error('PDF recebido está vazio');
      }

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
        throw new Error('PDF processado está vazio');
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

      // Log mais detalhado do erro
      if (error.response) {
        console.error('❌ Detalhes da resposta de erro:', {
          status: error.response.status,
          statusText: error.response.statusText,
          headers: error.response.headers,
          data: error.response.data
        });
      }

      if (error.response?.status === 404) {
        toast.error('Funcionário não encontrado.');
      } else if (error.response?.status === 403) {
        toast.error('Você não tem permissão para gerar esta ficha.');
      } else if (error.response?.status === 500) {
        toast.error('Erro interno do servidor ao gerar PDF.');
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
      setFilteredDeliveryHistory(deliveries); // Inicializa o filtro com todos os dados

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

  // Função para buscar confirmação de ficha
  const fetchFichaConfirmation = async () => {
    try {
      const response = await api.get(`/confirmations/ficha/employee/${id}`);
      setFichaConfirmation(response.data);
      console.log("Status de confirmação da ficha carregado:", response.data);
    } catch (error) {
      console.error("Erro ao buscar confirmação da ficha:", error);
      // Se não encontrar confirmação, define como null (aguardando confirmação)
      setFichaConfirmation(null);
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
        await fetchFichaConfirmation();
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

  // Função para filtrar histórico de entregas por EPI
  const handleSearchChange = (value) => {
    setSearchTerm(value);
  };

  // Função para limpar busca
  const clearSearch = () => {
    setSearchTerm('');
  };

  // useEffect para filtrar o histórico quando o termo de busca mudar
  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredDeliveryHistory(deliveryHistory);
    } else {
      const filtered = deliveryHistory.filter(item =>
        item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.equipmentCA.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.protectionType.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredDeliveryHistory(filtered);
    }
  }, [searchTerm, deliveryHistory]);

  // Função para combinar eventos e entregas para exibição na tabela
  const getCombinedHistoryForTable = () => {
    const combined = [];

    // Usar histórico filtrado em vez do histórico completo
    filteredDeliveryHistory.forEach(item => {
      combined.push({
        type: 'delivery',
        date: new Date(item.createdAt),
        data: item
      });
    });

    // Adicionar eventos (não filtrados, pois a busca é específica para EPIs)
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
    <div className="space-y-8">
      {/* Header com informações do colaborador */}
      <div className="space-y-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <User className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-foreground">
              Ficha de EPI
            </h1>
            <p className="text-sm font-medium text-muted-foreground">
              {employee?.name || 'Colaborador'}
            </p>
          </div>
        </div>
        {employee && (
          <div className="flex items-center space-x-4 ml-11">
            <Badge variant="outline" className="font-medium">
              Mat: {employee.matricula}
            </Badge>
            <Badge variant={employee.status === 'ativo' ? 'default' : 'secondary'} className="font-medium">
              {employee.status === 'ativo' ? 'Ativo' : employee.status === 'afastado' ? 'Afastado' : 'Desligado'}
            </Badge>
          </div>
        )}
      </div>

      {/* CAMPO DE BUSCA - Design Minimalista */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-6">
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-foreground">Buscar EPIs</h3>
              <p className="text-sm text-muted-foreground">
                Pesquise por nome do EPI, C.A. ou tipo de proteção
              </p>
            </div>

            <div className="relative max-w-md">
              <Input
                type="text"
                placeholder="Capacete"
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pr-10"
              />
              {searchTerm && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearSearch}
                  className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0 hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>

            {searchTerm && (
              <div className="text-sm text-muted-foreground">
                {filteredDeliveryHistory.length === 0 ? (
                  <span className="text-orange-600">
                    Nenhum EPI encontrado para "{searchTerm}"
                  </span>
                ) : (
                  <span className="text-green-600">
                    {filteredDeliveryHistory.length} registro(s) encontrado(s) para "{searchTerm}"
                  </span>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* CARDS DE ESTATÍSTICAS - Design Minimalista */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 rounded-xl bg-primary/10">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  {searchTerm ? 'Entregas Filtradas' : 'Total de Entregas'}
                </p>
                <p className="text-3xl font-bold tracking-tight text-foreground">
                  {filteredDeliveryHistory.filter(item => item.deliveryType === "entrega").length}
                </p>
                {searchTerm && (
                  <p className="text-xs text-muted-foreground mt-1">
                    de {deliveryHistory.filter(item => item.deliveryType === "entrega").length} total
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center space-x-4">
              <div className="p-3 rounded-xl bg-primary/10">
                <TrendingDown className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  {searchTerm ? 'Devoluções Filtradas' : 'Total de Devoluções'}
                </p>
                <p className="text-3xl font-bold tracking-tight text-foreground">
                  {filteredDeliveryHistory.filter(item => item.deliveryType === "devolucao").length}
                </p>
                {searchTerm && (
                  <p className="text-xs text-muted-foreground mt-1">
                    de {deliveryHistory.filter(item => item.deliveryType === "devolucao").length} total
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Action Buttons - Design Minimalista */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-6">
          <div className="flex flex-col space-y-4 lg:flex-row lg:items-center lg:justify-center lg:space-y-0">
            {/* Action Buttons - Mobile Stack */}
            <div className="flex flex-col space-y-3 lg:flex-row lg:items-center lg:space-y-0 lg:space-x-3">
              <Button
                variant="outline"
                onClick={handleOpenEditForm}
                className="w-full lg:w-auto flex items-center justify-center space-x-2 font-medium"
              >
                <Edit className="h-4 w-4" />
                <span>Editar Dados</span>
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowPreview(true)}
                className="w-full lg:w-auto flex items-center justify-center space-x-2 font-medium"
              >
                <Eye className="h-4 w-4" />
                <span>Visualizar Ficha de EPI</span>
              </Button>

              <Button
                variant="outline"
                onClick={generateEPIFormPDF}
                disabled={isGeneratingPDF}
                className="w-full lg:w-auto flex items-center justify-center space-x-2 font-medium"
              >
                <Download className="h-4 w-4" />
                <span>{isGeneratingPDF ? 'Gerando...' : 'Baixar Ficha de EPI'}</span>
              </Button>

              <Button
                onClick={handleViewAsos}
                className="w-full lg:w-auto flex items-center justify-center space-x-2 font-medium hover:opacity-90 transition-opacity"
                style={{
                  backgroundColor: '#E8EDEC',
                  color: '#1D493C',
                  border: '1px solid #E8EDEC'
                }}
              >
                <Stethoscope className="h-4 w-4" style={{ color: '#1D493C' }} />
                <span>Ver ASOs</span>
              </Button>

              <Button
                onClick={handleOpenRegisterForm}
                className="w-full lg:w-auto flex items-center justify-center space-x-2 font-medium"
              >
                <Plus className="h-4 w-4" />
                <span>Movimentar EPI</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Container para área de impressão */}
      <section className="mt-8">
        <div className="flex justify-center pb-6">
          <div className="max-w-6xl w-full px-4 sm:px-6 lg:px-8">

            {/* Área para ser impressa - Centralizada */}
            <section id="conteudo" className="pb-6">
              <EPIFormTemplate
                employee={employee}
                unit={employee?.unit}
                company={employee?.Company}
                deliveries={filteredDeliveryHistory}
                employeeEvents={employeeEvents}
                fichaConfirmation={fichaConfirmation}
                isForPDF={false}
              />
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

      {/* Modal de Preview da Ficha */}
      <EPIFormPreview
        open={showPreview}
        onOpenChange={setShowPreview}
        employee={employee}
        unit={employee?.unit}
        company={employee?.Company}
        deliveries={filteredDeliveryHistory}
        employeeEvents={employeeEvents}
        fichaConfirmation={fichaConfirmation}
        onGeneratePDF={() => {
          setShowPreview(false);
          generateEPIFormPDF();
        }}
        isGeneratingPDF={isGeneratingPDF}
      />

    </div>
  );
};

export default EmployeesEpiHistory;
