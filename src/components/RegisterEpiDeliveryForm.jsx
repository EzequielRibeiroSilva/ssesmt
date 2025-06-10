import PropTypes from "prop-types";
import { useState, useEffect } from "react";
import { createDelivery, getAllEquipment } from "../services/epi.service";
import SignatureCanvas from "react-signature-canvas";
import EnhancedSignaturePad from "./EnhancedSignaturePad";
import enhancedSignatureService from "../services/enhancedSignatureService";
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
import { HardHat, Signature, Loader2, CheckCircle, AlertTriangle, Mail, Shield } from "lucide-react";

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
  const [assinatura, setAssinatura] = useState(null);
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [signaturePadRef, setSignaturePadRef] = useState(null);
  const [loading, setLoading] = useState(true);
  const [useEnhancedSignature, setUseEnhancedSignature] = useState(true);
  const [enhancedSignatureData, setEnhancedSignatureData] = useState(null);
  const [deliveryId, setDeliveryId] = useState(null);

  // Estados para confirmação digital
  const [useEmailConfirmation, setUseEmailConfirmation] = useState(false);
  const [employeeEmail, setEmployeeEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);

  // Buscar email do colaborador automaticamente
  useEffect(() => {
    const fetchEmployeeEmail = async () => {
      if (employeeId) {
        try {
          const response = await api.get(`/employees/${employeeId}`);
          const employee = response.data.data;

          if (employee.email && employee.email.trim() !== '') {
            setEmployeeEmail(employee.email);
            setEmailError('');
            console.log("✅ Email do colaborador carregado:", employee.email);
          } else {
            console.warn("⚠️ Colaborador não possui email cadastrado");
            setEmailError('Colaborador não possui email cadastrado. Adicione um email na edição do colaborador.');
          }
        } catch (error) {
          console.error("❌ Erro ao buscar email do colaborador:", error);
          setEmailError('Erro ao carregar email do colaborador');
        }
      }
    };

    fetchEmployeeEmail();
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
    setAssinatura(null);
    setUseEmailConfirmation(false);
    setEmployeeEmail('');
    setEmailError('');
    console.log("Campos do formulário foram limpos.");
  };

  // Função para validar email
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Função para enviar confirmação por email
  const sendEmailConfirmation = async (deliveryId) => {
    if (!useEmailConfirmation || !employeeEmail) {
      return { success: true, skipped: true };
    }

    try {
      setSendingEmail(true);
      console.log('📧 Enviando confirmação por email...');

      const response = await api.post('/confirmations/epi', {
        employeeId,
        documentId: deliveryId,
        email: employeeEmail,
        expirationDays: 7
      });

      if (response.data.success) {
        console.log('✅ Email de confirmação enviado com sucesso');
        toast.success('Email de confirmação enviado com sucesso!');
        return { success: true, data: response.data.data };
      } else {
        throw new Error(response.data.message || 'Erro ao enviar email');
      }
    } catch (error) {
      console.error('❌ Erro ao enviar email de confirmação:', error);
      toast.error(`Erro ao enviar email: ${error.message}`);
      return { success: false, error: error.message };
    } finally {
      setSendingEmail(false);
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

        const deliveryDate = formData.data ? new Date(formData.data + 'T12:00:00.000Z').toISOString() : null;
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
            expirationDate: null,
            signature: "CONFIRMACAO_EMAIL", // Placeholder para confirmação por email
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
        assinatura,
      };

      console.log("📋 Dados capturados pelo formulário:", formData);
      console.log("📧 useEmailConfirmation:", useEmailConfirmation);
      console.log("✍️ assinatura:", !!assinatura);
      console.log("🔐 enhancedSignatureData:", !!enhancedSignatureData);

      // Verifica campos obrigatórios antes de salvar
      if (!formData.selectedEquipmentId || !formData.quantidade || !formData.data) {
        console.log("❌ Campos obrigatórios faltando");
        toast.error("Por favor, preencha todos os campos obrigatórios.");
        console.log("Formulário incompleto:", formData);
        return;
      }
      console.log("✅ Campos obrigatórios OK");

      // Sistema agora usa apenas confirmação por email
      console.log("✅ Validação OK - Sistema usa confirmação por email");

      // Validar email se confirmação por email estiver habilitada
      if (useEmailConfirmation) {
        console.log("📧 Validando email...");
        if (!employeeEmail) {
          console.log("❌ Email vazio");
          setEmailError('Email é obrigatório para confirmação digital');
          return;
        }
        if (!validateEmail(employeeEmail)) {
          console.log("❌ Email inválido");
          setEmailError('Email inválido');
          return;
        }
        setEmailError('');
        console.log("✅ Email válido");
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

      // Sistema migrado para confirmação por email - assinatura avançada removida

      // Enviar confirmação por email se habilitado
      if (useEmailConfirmation) {
        console.log("📧 Enviando confirmação por email...");
        const emailResult = await sendEmailConfirmation(deliveryResult.id);

        if (!emailResult.success) {
          console.warn("⚠️ Falha no envio de email, mas entrega foi salva:", emailResult.error);
          // Não bloquear o processo se o email falhar
        }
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

  const handleOpenSignaturePad = () => {
    setShowSignaturePad(true);
  };

  const handleCloseSignaturePad = () => {
    setShowSignaturePad(false);
  };

  const handleClearSignature = () => {
    if (signaturePadRef) {
      signaturePadRef.clear();
    }
  };

  const handleConfirmSignature = () => {
    if (signaturePadRef && !signaturePadRef.isEmpty()) {
      const signatureData = signaturePadRef.toDataURL();
      setAssinatura(signatureData);
      setShowSignaturePad(false);
      console.log("Assinatura confirmada:", signatureData);
    } else {
      toast.error("Por favor, forneça a assinatura antes de confirmar.");
    }
  };

  // Funções para assinatura avançada
  const handleEnhancedSignatureComplete = (signatureResult) => {
    console.log("✅ Assinatura avançada concluída:", signatureResult);

    // Extrair a imagem da assinatura do resultado
    const signatureImage = signatureResult.data?.signatureImage ||
                          signatureResult.signatureImage ||
                          signatureResult.data?.signature_image;

    if (!signatureImage) {
      console.error("❌ Imagem da assinatura não encontrada no resultado:", signatureResult);
      toast.error("Erro: Imagem da assinatura não foi capturada corretamente.");
      return;
    }

    // Armazenar dados da assinatura avançada
    setEnhancedSignatureData({
      signatureImage: signatureImage,
      signatureId: signatureResult.data?.id,
      timestamp: signatureResult.data?.timestamp,
      coordinates: signatureResult.data?.coordinates,
      confidenceScore: signatureResult.data?.confidenceScore || signatureResult.data?.confidence_score,
      fullResult: signatureResult // Guardar resultado completo para debug
    });

    // Também definir a assinatura tradicional para compatibilidade
    setAssinatura(signatureImage);

    setShowSignaturePad(false);
    console.log("✅ Dados da assinatura armazenados:", { signatureImage: signatureImage.substring(0, 50) + "..." });
  };

  const handleEnhancedSignatureError = (error) => {
    console.error("❌ Erro na assinatura avançada:", error);
    toast.error(`Erro na assinatura avançada: ${error.message}. Você pode usar a assinatura tradicional.`);
    setUseEnhancedSignature(false);
  };

  const handleSignatureTypeChange = (enhanced) => {
    setUseEnhancedSignature(enhanced);
    setAssinatura(null);
    setEnhancedSignatureData(null);
    console.log(`Tipo de assinatura alterado para: ${enhanced ? 'avançada' : 'tradicional'}`);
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
                {useEmailConfirmation ? 'Email' : 'Assinatura'}
              </Badge>
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="emailConfirmation"
                checked={useEmailConfirmation}
                onChange={(e) => {
                  setUseEmailConfirmation(e.target.checked);
                  if (!e.target.checked) {
                    setEmployeeEmail('');
                    setEmailError('');
                  }
                }}
                className="h-4 w-4 text-primary focus:ring-primary"
              />
              <Label htmlFor="emailConfirmation" className="text-sm font-normal cursor-pointer">
                Enviar confirmação por email
                <Badge variant="secondary" className="ml-2 text-xs">
                  Recomendado
                </Badge>
              </Label>
            </div>

            {useEmailConfirmation && (
              <div className="space-y-2 ml-6">
                <Label htmlFor="employeeEmail">Email do Funcionário *</Label>
                <Input
                  id="employeeEmail"
                  type="email"
                  value={employeeEmail}
                  readOnly
                  placeholder="Email será carregado automaticamente"
                  className={`bg-muted ${emailError ? 'border-red-500' : ''}`}
                />
                {emailError && (
                  <p className="text-sm text-red-600">{emailError}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Email carregado automaticamente do cadastro do colaborador. Para alterar, edite o colaborador.
                </p>
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              {useEmailConfirmation
                ? "Confirmação digital por email - mais prática e com maior validade jurídica"
                : "Assinatura tradicional ou avançada será necessária"
              }
            </p>
          </div>

          {/* Tipo de Assinatura - só mostrar se não estiver usando confirmação por email */}
          {/* Sistema migrado para confirmação por email - assinatura manual removida */}



          {/* Status da confirmação por email */}
          {useEmailConfirmation && employeeEmail && (
            <Alert>
              <Mail className="h-4 w-4" />
              <AlertDescription>
                Confirmação por email configurada para: <strong>{employeeEmail}</strong>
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
              !employeeEmail ||
              sendingEmail
            }
          >
            {loading || sendingEmail ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                {sendingEmail ? 'Enviando email...' : 'Salvando...'}
              </>
            ) : (
              'Salvar'
            )}
          </Button>
        </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Assinatura */}
      {showSignaturePad && (
        <Dialog open={showSignaturePad} onOpenChange={handleCloseSignaturePad}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center space-x-2">
                <Signature className="h-5 w-5 text-primary" />
                <span>
                  {useEnhancedSignature ? "Assinatura Digital Avançada" : "Assinatura do Colaborador"}
                </span>
              </DialogTitle>
              <DialogDescription>
                {useEnhancedSignature
                  ? "Assinatura com recursos avançados de segurança e verificação"
                  : "Capture a assinatura do colaborador no campo abaixo"
                }
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {useEnhancedSignature ? (
                <EnhancedSignaturePad
                  documentId={null} // Será preenchido após criar a entrega
                  employeeId={employeeId}
                  onSignatureComplete={handleEnhancedSignatureComplete}
                  onError={handleEnhancedSignatureError}
                  signatureType={tipoMovimentacao === "entrega" ? "delivery" : "return"}
                  userRole="common"
                  companyId={null}
                />
              ) : (
                <div className="space-y-4">
                  <div className="border border-border rounded-lg p-4">
                    <SignatureCanvas
                      penColor="black"
                      canvasProps={{
                        width: 500,
                        height: 300,
                        className: "border border-border rounded-md w-full",
                      }}
                      ref={(ref) => setSignaturePadRef(ref)}
                    />
                  </div>

                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleClearSignature}
                    >
                      Limpar
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCloseSignaturePad}
                    >
                      Fechar
                    </Button>
                    <Button
                      type="button"
                      onClick={handleConfirmSignature}
                    >
                      Confirmar
                    </Button>
                  </DialogFooter>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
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
