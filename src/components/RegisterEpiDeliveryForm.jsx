import PropTypes from "prop-types";
import { useState, useEffect } from "react";
import { createDelivery, getAllEquipment } from "../services/epi.service";
import SignatureCanvas from "react-signature-canvas";
import EnhancedSignaturePad from "./EnhancedSignaturePad";
import enhancedSignatureService from "../services/enhancedSignatureService";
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
import { HardHat, Signature, Loader2, CheckCircle, AlertTriangle } from "lucide-react";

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
    console.log("Campos do formulário foram limpos.");
  };

  const saveToAPI = async (formData) => {
    if (!employeeId) {
        console.error("Erro: employeeId está indefinido.");
        toast.error("Erro ao salvar os dados. ID do colaborador não encontrado.");
        return null;
    }

    try {
        console.log("Preparando dados para salvar na API...");
        const deliveryData = {
            employeeId,
            deliveryDate: formData.data ? new Date(formData.data).toISOString() : null,
            equipmentId: formData.selectedEquipmentId, // Enviar o ID do equipamento
            quantity: parseInt(formData.quantidade, 10),
            nextReplacement: formData.proximaReposicao
                ? new Date(formData.proximaReposicao).toISOString()
                : null,
            returnDate:
                formData.tipoMovimentacao === "devolucao"
                    ? new Date(formData.data).toISOString()
                    : null,
            signature: formData.assinatura,
            deliveryType: formData.tipoMovimentacao,
            registeredBy,
            status: formData.tipoMovimentacao === "entrega" ? "pendente" : "resolvido",
        };

        console.log("Dados formatados para API:", deliveryData);

        const result = await createDelivery(deliveryData);

        console.log("Dados salvos com sucesso na API:", result);
        return result; // Retornar o resultado para obter o ID
    } catch (error) {
        console.error("Erro ao salvar na API:", error);
        toast.error("Erro ao salvar os dados. Por favor, tente novamente.");
        throw error;
    }
};

  

  const handleSave = async () => {
    const formData = {
      ca,
      quantidade,
      selectedEquipmentId,
      tipoMovimentacao,
      data,
      proximaReposicao: tipoMovimentacao === "entrega" ? proximaReposicao : null,
      assinatura,
    };

    console.log("Dados capturados pelo formulário:", formData);

    // Verifica campos obrigatórios antes de salvar
    if (!formData.selectedEquipmentId || !formData.quantidade || !formData.data) {
      toast.error("Por favor, preencha todos os campos obrigatórios.");
      console.log("Formulário incompleto:", formData);
      return;
    }

    // Verificar se tem assinatura (tradicional ou avançada)
    if (!formData.assinatura && !enhancedSignatureData) {
      toast.error("Por favor, forneça a assinatura.");
      return;
    }

    try {
      // Salvar entrega na API tradicional primeiro
      const deliveryResult = await saveToAPI(formData);

      if (!deliveryResult || !deliveryResult.id) {
        throw new Error("Falha ao criar entrega - ID não retornado");
      }

      console.log("✅ Entrega criada com ID:", deliveryResult.id);

      // Se usou assinatura avançada, criar registro de assinatura avançada
      if (useEnhancedSignature && enhancedSignatureData) {
        console.log("🖋️ Criando registro de assinatura avançada...");

        try {
          // Usar os dados preparados da assinatura avançada
          const signaturePayload = {
            documentId: deliveryResult.id, // Agora temos o ID real da entrega
            employeeId: employeeId,
            signatureImage: enhancedSignatureData.signatureImage,
            signatureType: tipoMovimentacao === "entrega" ? "delivery" : "return",
            userRole: "common",
            companyId: null
          };

          // Se temos dados de geolocalização e contexto da assinatura preparada
          if (enhancedSignatureData.signatureData) {
            signaturePayload.geolocationData = enhancedSignatureData.signatureData.currentLocation;
            signaturePayload.deviceData = enhancedSignatureData.signatureData.deviceData;
            signaturePayload.applicationData = enhancedSignatureData.signatureData.applicationData;
          }

          console.log("📤 Payload da assinatura avançada:", {
            documentId: signaturePayload.documentId,
            employeeId: signaturePayload.employeeId,
            signatureType: signaturePayload.signatureType,
            hasGeolocation: !!signaturePayload.geolocationData,
            hasDeviceData: !!signaturePayload.deviceData
          });

          await enhancedSignatureService.createEnhancedSignature(signaturePayload);

          console.log("✅ Assinatura avançada criada com sucesso");
        } catch (enhancedError) {
          console.warn("⚠️ Falha na assinatura avançada, mas entrega foi salva:", enhancedError);
          // Não bloquear o processo se a assinatura avançada falhar
        }
      }

      // Passar os dados para o componente pai (caso necessário)
      onSave(formData);

      // Mostrar mensagem de sucesso
      toast.success("Entrega de EPI registrada com sucesso!");

      // Fechar o formulário
      onClose();

    } catch (error) {
      console.error("❌ Erro no processo de salvamento:", error);
      // O erro já foi tratado em saveToAPI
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
              <Label htmlFor="proximaReposicao">Próxima Reposição *</Label>
              <Input
                id="proximaReposicao"
                type="date"
                value={proximaReposicao}
                onChange={(e) => setProximaReposicao(e.target.value)}
                required
              />
            </div>
          )}

          {/* Tipo de Assinatura */}
          <div className="space-y-3">
            <Label>Tipo de Assinatura</Label>
            <div className="flex flex-col space-y-3">
              <div className="flex items-center space-x-2">
                <input
                  type="radio"
                  id="enhanced"
                  name="signatureType"
                  checked={useEnhancedSignature}
                  onChange={() => handleSignatureTypeChange(true)}
                  className="h-4 w-4 text-primary focus:ring-primary"
                />
                <Label htmlFor="enhanced" className="text-sm font-normal cursor-pointer">
                  Assinatura Avançada
                  <Badge variant="secondary" className="ml-2 text-xs">
                    Recomendado
                  </Badge>
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="radio"
                  id="traditional"
                  name="signatureType"
                  checked={!useEnhancedSignature}
                  onChange={() => handleSignatureTypeChange(false)}
                  className="h-4 w-4 text-primary focus:ring-primary"
                />
                <Label htmlFor="traditional" className="text-sm font-normal cursor-pointer">
                  Assinatura Tradicional
                </Label>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {useEnhancedSignature
                ? "Inclui timestamp, geolocalização e verificação de integridade"
                : "Assinatura básica sem recursos avançados"
              }
            </p>
          </div>

          {/* Status da assinatura */}
          {(assinatura || enhancedSignatureData) && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Assinatura capturada com sucesso
                {enhancedSignatureData && (
                  <Badge variant="outline" className="ml-2">
                    Assinatura Digital Avançada
                  </Badge>
                )}
              </AlertDescription>
            </Alert>
          )}

          {/* Botão para capturar assinatura */}
          <Button
            type="button"
            variant="outline"
            onClick={handleOpenSignaturePad}
            className="w-full"
          >
            <Signature className="h-4 w-4 mr-2" />
            {useEnhancedSignature ? "Assinatura Avançada" : "Pegar assinatura do colaborador"}
          </Button>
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
            disabled={!selectedEquipmentId || !quantidade || !data || (tipoMovimentacao === "entrega" && !proximaReposicao)}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Salvando...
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
