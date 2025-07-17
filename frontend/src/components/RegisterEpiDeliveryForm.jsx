import PropTypes from "prop-types";
import { useState, useEffect } from "react";
import { createDelivery, getAllEquipment } from "../services/epi.service";


import api from "../services/api";
import { toast } from "sonner";

// ShadCN UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";

// Icons
import { HardHat, Loader2, CheckCircle, AlertTriangle, MessageCircle, Shield } from "lucide-react";

const RegisterEpiDeliveryForm = ({ onClose, onSave, employeeId, registeredBy }) => {
  const [ca, setCa] = useState("");
  const [quantidade, setQuantidade] = useState("");
  const [selectedEquipmentId, setSelectedEquipmentId] = useState("");
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [equipmentList, setEquipmentList] = useState([]);
  const [filteredEquipments, setFilteredEquipments] = useState([]);
  const [showAllEquipments, setShowAllEquipments] = useState(false);
  const [employeeFunction, setEmployeeFunction] = useState(null);
  const [tipoMovimentacao, setTipoMovimentacao] = useState("entrega");
  const [data, setData] = useState("");
  const [proximaReposicao, setProximaReposicao] = useState("");

  const [loading, setLoading] = useState(true);


  // Estados para confirmação digital
  const [useWhatsAppConfirmation, setUseWhatsAppConfirmation] = useState(false);
  const [employeeWhatsApp, setEmployeeWhatsApp] = useState('');
  const [whatsappError, setWhatsappError] = useState('');
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);

  // Buscar WhatsApp do colaborador automaticamente
  useEffect(() => {
    const fetchEmployeeWhatsApp = async () => {
      if (employeeId) {
        try {
          const response = await api.get(`/employees/${employeeId}`);
          const employee = response.data.data;

          if (employee.phone && employee.phone.trim() !== '') {
            setEmployeeWhatsApp(employee.phone);
            setWhatsappError('');
            console.log("✅ WhatsApp do colaborador carregado:", employee.phone);
          } else {
            console.warn("⚠️ Colaborador não possui WhatsApp cadastrado");
            setWhatsappError('Colaborador não possui WhatsApp cadastrado. Adicione um número na edição do colaborador.');
          }
        } catch (error) {
          console.error("❌ Erro ao buscar WhatsApp do colaborador:", error);
          setWhatsappError('Erro ao carregar WhatsApp do colaborador');
        }
      }
    };

    fetchEmployeeWhatsApp();
  }, [employeeId]);

  // Carregar EPIs filtrados por função do colaborador
  useEffect(() => {
    const fetchEquipmentByEmployee = async () => {
      if (!employeeId) return;

      try {
        setLoading(true);

        // Primeiro, tentar buscar EPIs filtrados por função
        const response = await api.get(`/functions/employee/${employeeId}/equipments`);
        console.log("Resposta da API de EPIs por função:", response.data);

        if (response.data && response.data.data) {
          const { employee, equipments, summary } = response.data.data;

          setEmployeeFunction(employee.function);
          setEquipmentList(equipments || []);
          setFilteredEquipments(equipments || []);

          console.log("EPIs carregados para colaborador:", {
            employee: employee.name,
            function: employee.function?.name || 'Sem função',
            equipmentCount: equipments?.length || 0,
            hasFunction: summary?.hasFunction,
            filtered: summary?.filtered
          });

          // Se não tem função ou não há EPIs filtrados, mostrar aviso
          if (!summary?.hasFunction || equipments?.length === 0) {
            console.log("Colaborador sem função ou sem EPIs específicos");

            // Se não tem função, carregar todos os EPIs como fallback
            if (!summary?.hasFunction) {
              try {
                const equipment = await getAllEquipment();
                setEquipmentList(equipment);
                setFilteredEquipments(equipment);
                setShowAllEquipments(true);
                console.log("Colaborador sem função: carregando todos os EPIs");
              } catch (fallbackError) {
                console.error("Erro ao carregar todos os EPIs:", fallbackError);
              }
            }
          }
        } else {
          console.warn("Estrutura de resposta inesperada:", response.data);
          setEquipmentList([]);
          setFilteredEquipments([]);
        }
      } catch (error) {
        console.error("Erro ao carregar EPIs por função:", error);

        // Fallback: carregar todos os EPIs se a nova API falhar
        try {
          const equipment = await getAllEquipment();
          setEquipmentList(equipment);
          setFilteredEquipments(equipment);
          setShowAllEquipments(true);
          console.log("Fallback: todos os EPIs carregados");
        } catch (fallbackError) {
          console.error("Erro no fallback:", fallbackError);
          toast.error("Erro ao carregar lista de equipamentos");
          setEquipmentList([]);
          setFilteredEquipments([]);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchEquipmentByEmployee();
  }, [employeeId]);

  // Função para alternar entre EPIs filtrados e todos os EPIs
  const toggleShowAllEquipments = async () => {
    if (showAllEquipments) {
      // Voltar para EPIs filtrados
      setEquipmentList(filteredEquipments);
      setShowAllEquipments(false);
    } else {
      // Mostrar todos os EPIs
      try {
        const allEquipments = await getAllEquipment();
        setEquipmentList(allEquipments);
        setShowAllEquipments(true);
      } catch (error) {
        console.error("Erro ao carregar todos os EPIs:", error);
        toast.error("Erro ao carregar todos os EPIs");
      }
    }
  };

  // Função para lidar com a seleção de EPI
  const handleEquipmentSelect = (equipmentId) => {
    const equipment = equipmentList.find(eq => eq.id === equipmentId);
    if (equipment) {
      setSelectedEquipmentId(equipmentId);
      setSelectedEquipment(equipment);
      setCa(equipment.ca);
      console.log("EPI selecionado:", equipment);
    } else {
      setSelectedEquipmentId("");
      setSelectedEquipment(null);
      setCa("");
    }
  };

  const handleClear = () => {
    setCa("");
    setQuantidade("");
    setSelectedEquipmentId("");
    setSelectedEquipment(null);
    setTipoMovimentacao("entrega");
    setData("");
    setProximaReposicao("");

    setUseWhatsAppConfirmation(false);
    setEmployeeWhatsApp('');
    setWhatsappError('');
    console.log("Campos do formulário foram limpos.");
  };

  // Função para validar WhatsApp
  const validateWhatsApp = (phone) => {
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    return phoneRegex.test(phone.replace(/\s/g, ''));
  };

  // Função para enviar confirmação por WhatsApp
  const sendWhatsAppConfirmation = async (deliveryId) => {
    console.log('🚀 [WHATSAPP FRONTEND] === INICIANDO ENVIO DE CONFIRMAÇÃO ===');
    console.log('🚀 [WHATSAPP FRONTEND] Parâmetros:', {
      deliveryId,
      useWhatsAppConfirmation,
      employeeWhatsApp,
      employeeId
    });

    if (!useWhatsAppConfirmation || !employeeWhatsApp) {
      console.log('⏭️ [WHATSAPP FRONTEND] Pulando envio:', {
        useWhatsAppConfirmation,
        hasEmployeeWhatsApp: !!employeeWhatsApp
      });
      return { success: true, skipped: true };
    }

    try {
      setSendingWhatsApp(true);
      console.log('📱 [WHATSAPP FRONTEND] Enviando confirmação por WhatsApp...');

      const payload = {
        employeeId,
        documentId: deliveryId,
        whatsappNumber: employeeWhatsApp,
        expirationDays: 7
      };

      console.log('📤 [WHATSAPP FRONTEND] Payload da requisição:', payload);
      console.log('🌐 [WHATSAPP FRONTEND] URL da requisição: /confirmations/epi');

      const response = await api.post('/confirmations/epi', payload);

      console.log('📥 [WHATSAPP FRONTEND] Resposta da API:', {
        status: response.status,
        data: response.data,
        headers: response.headers
      });

      if (response.data.success) {
        console.log('✅ [WHATSAPP FRONTEND] WhatsApp de confirmação enviado com sucesso');
        toast.success('WhatsApp de confirmação enviado com sucesso!');
        return { success: true, data: response.data.data };
      } else {
        console.log('❌ [WHATSAPP FRONTEND] API retornou success: false:', response.data);
        throw new Error(response.data.message || 'Erro ao enviar WhatsApp');
      }
    } catch (error) {
      console.error('❌ [WHATSAPP FRONTEND] Erro ao enviar WhatsApp de confirmação:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        stack: error.stack
      });
      toast.error(`Erro ao enviar WhatsApp: ${error.response?.data?.message || error.message}`);
      return { success: false, error: error.response?.data?.message || error.message };
    } finally {
      setSendingWhatsApp(false);
      console.log('🏁 [WHATSAPP FRONTEND] Finalizando envio de confirmação');
    }
  };

  const saveToAPI = async (formData) => {
    console.log("🔄 saveToAPI iniciado");

    if (!employeeId) {
        console.error("❌ Erro: employeeId está indefinido.");
        toast.error("Erro ao salvar os dados. ID do colaborador não encontrado.");
        return null;
    }

    try {
        console.log("📝 Preparando dados para salvar na API...");

        // Validar dados obrigatórios
        if (!employeeId) {
            throw new Error("ID do funcionário é obrigatório");
        }
        if (!formData.selectedEquipmentId) {
            throw new Error("ID do equipamento é obrigatório");
        }
        if (!formData.data) {
            throw new Error("Data é obrigatória");
        }
        if (!formData.quantidade || parseInt(formData.quantidade, 10) <= 0) {
            throw new Error("Quantidade deve ser maior que zero");
        }
        if (!formData.tipoMovimentacao) {
            throw new Error("Tipo de movimentação é obrigatório");
        }

        // Validar e formatar datas
        console.log("📅 Data original:", formData.data);
        console.log("📅 Próxima reposição original:", formData.proximaReposicao);

        // Para entregas: deliveryDate = data do formulário, returnDate = null
        // Para devoluções: deliveryDate = null, returnDate = data do formulário
        const deliveryDate = formData.tipoMovimentacao === "entrega" && formData.data
            ? new Date(formData.data + 'T12:00:00.000Z').toISOString()
            : null;
        const nextReplacement = formData.proximaReposicao && formData.proximaReposicao.trim() !== ""
            ? new Date(formData.proximaReposicao + 'T12:00:00.000Z').toISOString()
            : null;
        const returnDate = formData.tipoMovimentacao === "devolucao" && formData.data
            ? new Date(formData.data + 'T12:00:00.000Z').toISOString()
            : null;

        console.log("📅 Data formatada:", deliveryDate);
        console.log("📅 Próxima reposição formatada:", nextReplacement);
        console.log("📅 Data de retorno formatada:", returnDate);

        const deliveryData = {
            employeeId,
            equipmentId: formData.selectedEquipmentId,
            quantity: parseInt(formData.quantidade, 10),
            deliveryDate,
            deliveryType: formData.tipoMovimentacao,
            nextReplacement,
            returnDate,
            signature: null, // Campo será preenchido apenas após confirmação digital
            registeredBy: registeredBy || null,
            status: formData.tipoMovimentacao === "entrega" ? "pendente" : "resolvido",
        };

        // Log dos dados que serão enviados (sem dados sensíveis)
        console.log("Dados formatados para API:", {
            employeeId: deliveryData.employeeId,
            equipmentId: deliveryData.equipmentId,
            quantity: deliveryData.quantity,
            deliveryDate: deliveryData.deliveryDate,
            deliveryType: deliveryData.deliveryType,
            hasNextReplacement: !!deliveryData.nextReplacement,
            hasReturnDate: !!deliveryData.returnDate,
            hasSignature: !!deliveryData.signature,
            status: deliveryData.status
        });

        console.log("📡 Chamando createDelivery...");
        const result = await createDelivery(deliveryData);
        console.log("📨 Resposta do createDelivery:", result);

        console.log("✅ Entrega salva com sucesso:", {
            id: result?.id,
            status: result?.status
        });
        return result;
    } catch (error) {
        console.error("❌ Erro ao salvar na API:", error);
        console.error("❌ Tipo do erro:", typeof error);
        console.error("❌ Mensagem do erro:", error?.message);
        console.error("❌ String do erro:", String(error));

        // Mensagens de erro mais específicas
        const errorMessage = error?.message || String(error) || '';
        if (errorMessage.includes("UUID")) {
            toast.error("Erro nos dados do formulário. Verifique se todos os campos estão preenchidos corretamente.");
        } else if (errorMessage.includes("Data")) {
            toast.error("Erro na data informada. Verifique o formato da data.");
        } else if (errorMessage.includes("Quantidade")) {
            toast.error("Quantidade inválida. Informe um número maior que zero.");
        } else {
            toast.error(`Erro ao salvar os dados: ${errorMessage}`);
        }

        throw error;
    }
};

  

  const handleSave = async () => {
    console.log("🔄 handleSave iniciado");

    try {
      const formData = {
        ca,
        quantidade,
        selectedEquipmentId,
        tipoMovimentacao,
        data,
        proximaReposicao: tipoMovimentacao === "entrega" ? proximaReposicao : null,

      };

      console.log("📋 Dados capturados pelo formulário:", formData);
      console.log("📱 useWhatsAppConfirmation:", useWhatsAppConfirmation);

      // Verifica campos obrigatórios antes de salvar
      if (!formData.selectedEquipmentId || !formData.quantidade || !formData.data) {
        console.log("❌ Campos obrigatórios faltando");
        toast.error("Por favor, preencha todos os campos obrigatórios.");
        console.log("Formulário incompleto:", formData);
        return;
      }
      console.log("✅ Campos obrigatórios OK");

      // Sistema agora usa apenas confirmação por WhatsApp
      console.log("✅ Validação OK - Sistema usa confirmação por WhatsApp");

      // Validar WhatsApp se confirmação por WhatsApp estiver habilitada
      if (useWhatsAppConfirmation) {
        console.log("📱 Validando WhatsApp...");
        if (!employeeWhatsApp) {
          console.log("❌ WhatsApp vazio");
          setWhatsappError('WhatsApp é obrigatório para confirmação digital');
          return;
        }
        if (!validateWhatsApp(employeeWhatsApp)) {
          console.log("❌ WhatsApp inválido");
          setWhatsappError('Número de WhatsApp inválido');
          return;
        }
        setWhatsappError('');
        console.log("✅ WhatsApp válido");
      }

      console.log("🚀 Iniciando salvamento na API...");
      // Salvar entrega na API tradicional primeiro
      const deliveryResult = await saveToAPI(formData);
      console.log("📤 Resultado da API:", deliveryResult);

      if (!deliveryResult || !deliveryResult.id) {
        console.log("❌ Resultado inválido da API:", deliveryResult);
        throw new Error("Falha ao criar entrega - ID não retornado");
      }

      console.log("✅ Entrega criada com ID:", deliveryResult.id);

      // Sistema migrado para confirmação por WhatsApp - assinatura avançada removida

      // Enviar confirmação por WhatsApp se habilitado
      if (useWhatsAppConfirmation) {
        console.log("📱 [FORM HANDLER] Iniciando processo de envio de WhatsApp...");
        console.log("📱 [FORM HANDLER] Dados da entrega criada:", {
          deliveryId: deliveryResult.id,
          employeeId,
          whatsappNumber: employeeWhatsApp
        });

        const whatsappResult = await sendWhatsAppConfirmation(deliveryResult.id);

        console.log("📱 [FORM HANDLER] Resultado do envio de WhatsApp:", whatsappResult);

        if (!whatsappResult.success && !whatsappResult.skipped) {
          console.warn("⚠️ [FORM HANDLER] Falha no envio de WhatsApp, mas entrega foi salva:", whatsappResult.error);
          // Não bloquear o processo se o WhatsApp falhar
        } else if (whatsappResult.skipped) {
          console.log("⏭️ [FORM HANDLER] Envio de WhatsApp foi pulado");
        } else {
          console.log("✅ [FORM HANDLER] WhatsApp enviado com sucesso!");
        }
      } else {
        console.log("🚫 [FORM HANDLER] Confirmação por WhatsApp está desabilitada");
      }

      // Passar os dados para o componente pai (caso necessário)
      onSave(formData);

      // Mostrar mensagem de sucesso
      toast.success("Entrega de EPI registrada com sucesso!");

      // Fechar o formulário
      onClose();

    } catch (error) {
      console.error("❌ Erro no handleSave:", error);
      console.error("❌ Detalhes do erro:", {
        message: error?.message,
        name: error?.name,
        stack: error?.stack
      });

      const errorMessage = error?.message || 'Erro desconhecido';
      toast.error(`Erro ao processar: ${errorMessage}`);
    }
  };





  return (
    <>
      <Dialog open={true} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <HardHat className="h-5 w-5 text-primary" />
            <span>Registrar Entrega de EPI</span>
          </DialogTitle>
          <DialogDescription>
            Preencha os dados para registrar a entrega ou devolução de EPI
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Informações da função do colaborador */}
          {employeeFunction && (
            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription>
                <strong>Função:</strong> {employeeFunction.name}
                {!showAllEquipments && (
                  <span className="text-muted-foreground"> - Mostrando EPIs específicos desta função</span>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Seleção de EPI */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="equipment">Selecionar EPI *</Label>
              {employeeFunction && filteredEquipments.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={toggleShowAllEquipments}
                >
                  {showAllEquipments ? 'Mostrar EPIs da Função' : 'Ver Todos os EPIs'}
                </Button>
              )}
            </div>

            {loading ? (
              <div className="flex items-center space-x-2 py-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm text-muted-foreground">Carregando EPIs...</span>
              </div>
            ) : equipmentList.length === 0 ? (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  {employeeFunction
                    ? 'Nenhum EPI associado à função deste colaborador. Use o botão "Ver Todos os EPIs" para selecionar manualmente.'
                    : 'Colaborador sem função definida. Todos os EPIs estão disponíveis.'
                  }
                </AlertDescription>
              </Alert>
            ) : (
              <Select value={selectedEquipmentId} onValueChange={handleEquipmentSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione um EPI" />
                </SelectTrigger>
                <SelectContent>
                  {equipmentList.map((equipment) => (
                    <SelectItem key={equipment.id} value={equipment.id}>
                      <div className="flex items-center justify-between w-full">
                        <span>{equipment.ca} - {equipment.description}</span>
                        {equipment.mandatory && (
                          <Badge variant="destructive" className="ml-2 text-xs">
                            Obrigatório
                          </Badge>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {/* Contador de EPIs */}
            <div className="text-xs text-muted-foreground">
              {equipmentList.length > 0 && (
                <>
                  {equipmentList.length} EPI(s) disponível(eis)
                  {employeeFunction && !showAllEquipments && (
                    <span> para a função {employeeFunction.name}</span>
                  )}
                </>
              )}
            </div>
          </div>

          {/* EPI Selecionado */}
          {selectedEquipment && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span>EPI Selecionado</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0 space-y-2">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="font-medium">C.A.:</span>
                    <Badge variant="outline" className="ml-2">{selectedEquipment.ca}</Badge>
                  </div>
                  <div>
                    <span className="font-medium">Tipo:</span>
                    <span className="ml-2 text-muted-foreground">
                      {selectedEquipment.protectionType || 'Não especificado'}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="font-medium">Descrição:</span>
                  <p className="text-muted-foreground">{selectedEquipment.description}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Quantidade */}
          <div className="space-y-2">
            <Label htmlFor="quantidade">Quantidade *</Label>
            <Input
              id="quantidade"
              type="number"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              placeholder="Digite a quantidade"
              required
              min="1"
            />
          </div>

          {/* Tipo de Movimentação */}
          <div className="space-y-3">
            <Label>Tipo de Movimentação *</Label>
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-2">
                <input
                  type="radio"
                  id="entrega"
                  name="movimentacao"
                  checked={tipoMovimentacao === "entrega"}
                  onChange={() => setTipoMovimentacao("entrega")}
                  className="h-4 w-4 text-primary focus:ring-primary"
                />
                <Label htmlFor="entrega" className="text-sm font-normal cursor-pointer">
                  Entrega
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="radio"
                  id="devolucao"
                  name="movimentacao"
                  checked={tipoMovimentacao === "devolucao"}
                  onChange={() => setTipoMovimentacao("devolucao")}
                  className="h-4 w-4 text-primary focus:ring-primary"
                />
                <Label htmlFor="devolucao" className="text-sm font-normal cursor-pointer">
                  Devolução
                </Label>
              </div>
            </div>
          </div>

          {/* Data da entrega/devolução */}
          <div className="space-y-2">
            <Label htmlFor="data">Data *</Label>
            <Input
              id="data"
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              required
            />
          </div>

          {/* Próxima reposição (apenas para entregas) */}
          {tipoMovimentacao === "entrega" && (
            <div className="space-y-2">
              <Label htmlFor="proximaReposicao">Próxima Reposição</Label>
              <Input
                id="proximaReposicao"
                type="date"
                value={proximaReposicao}
                onChange={(e) => setProximaReposicao(e.target.value)}
              />
            </div>
          )}

          {/* Opção de Confirmação Digital */}
          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-medium">Método de Confirmação</Label>
              <Badge variant="outline" className="text-xs">
                {useWhatsAppConfirmation ? 'WhatsApp' : 'Desabilitado'}
              </Badge>
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="whatsappConfirmation"
                checked={useWhatsAppConfirmation}
                onChange={(e) => {
                  setUseWhatsAppConfirmation(e.target.checked);
                  if (!e.target.checked) {
                    setEmployeeWhatsApp('');
                    setWhatsappError('');
                  }
                }}
                className="h-4 w-4 text-primary focus:ring-primary"
              />
              <Label htmlFor="whatsappConfirmation" className="text-sm font-normal cursor-pointer">
                Enviar confirmação por WhatsApp
                <Badge variant="secondary" className="ml-2 text-xs">
                  Recomendado
                </Badge>
              </Label>
            </div>

            {useWhatsAppConfirmation && (
              <div className="space-y-2 ml-6">
                <Label htmlFor="employeeWhatsApp">WhatsApp do Funcionário *</Label>
                <Input
                  id="employeeWhatsApp"
                  type="tel"
                  value={employeeWhatsApp}
                  readOnly
                  placeholder="WhatsApp será carregado automaticamente"
                  className={`bg-muted ${whatsappError ? 'border-red-500' : ''}`}
                />
                {whatsappError && (
                  <p className="text-sm text-red-600">{whatsappError}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  WhatsApp carregado automaticamente do cadastro do colaborador. Para alterar, edite o colaborador.
                </p>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              {useWhatsAppConfirmation
                ? "Confirmação digital por WhatsApp - mais prática e com maior validade jurídica"
                : "Ative a confirmação por WhatsApp para validar a entrega"
              }
            </p>
          </div>

          {/* Tipo de Assinatura - só mostrar se não estiver usando confirmação por WhatsApp */}
          {/* Sistema migrado para confirmação por WhatsApp - assinatura manual removida */}



          {/* Status da confirmação por WhatsApp */}
          {useWhatsAppConfirmation && employeeWhatsApp && (
            <Alert>
              <MessageCircle className="h-4 w-4" />
              <AlertDescription>
                Confirmação por WhatsApp configurada para: <strong>{employeeWhatsApp}</strong>
                <Badge variant="outline" className="ml-2">
                  Confirmação Digital
                </Badge>
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleClear}
          >
            Limpar
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
          >
            Fechar
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={
              !selectedEquipmentId ||
              !quantidade ||
              !data ||
              !employeeWhatsApp ||
              sendingWhatsApp
            }
          >
            {loading || sendingWhatsApp ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {sendingWhatsApp ? 'Enviando WhatsApp...' : 'Salvando...'}
              </>
            ) : (
              'Salvar'
            )}
          </Button>
        </DialogFooter>
        </DialogContent>
      </Dialog>


    </>
  );
};

RegisterEpiDeliveryForm.propTypes = {
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  employeeId: PropTypes.string.isRequired,
  registeredBy: PropTypes.string.isRequired,
};

export default RegisterEpiDeliveryForm;
