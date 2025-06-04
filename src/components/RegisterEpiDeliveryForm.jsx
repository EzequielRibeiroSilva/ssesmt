import PropTypes from "prop-types";
import { useState, useEffect } from "react";
import { createDelivery, getAllEquipment } from "../services/epi.service";
import SignatureCanvas from "react-signature-canvas";
import EnhancedSignaturePad from "./EnhancedSignaturePad";
import enhancedSignatureService from "../services/enhancedSignatureService";
import { toast } from "sonner";

const RegisterEpiDeliveryForm = ({ onClose, onSave, employeeId, registeredBy }) => {
  const [ca, setCa] = useState("");
  const [quantidade, setQuantidade] = useState("");
  const [selectedEquipmentId, setSelectedEquipmentId] = useState("");
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [equipmentList, setEquipmentList] = useState([]);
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

  // Carregar lista de EPIs ao montar o componente
  useEffect(() => {
    const fetchEquipment = async () => {
      try {
        setLoading(true);
        const equipment = await getAllEquipment();
        setEquipmentList(equipment);
        console.log("EPIs carregados:", equipment);
      } catch (error) {
        console.error("Erro ao carregar EPIs:", error);
        toast.error("Erro ao carregar lista de EPIs. Tente novamente.");
      } finally {
        setLoading(false);
      }
    };

    fetchEquipment();
  }, []);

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
    <div className="fixed inset-0 bg-gray-700 bg-opacity-20  flex items-center justify-center z-50">

      <div className="bg-white rounded-md p-8 w-[380px]">

        <h2 className="mb-4 font-semibold text-[#09090b]">Registrar Entrega de EPI</h2>

        <label className="block font-medium text-sm mb-2">Selecionar EPI</label>
        {loading ? (
          <div className="flex items-center justify-center py-2 mb-4">
            <p className="text-sm text-gray-500">Carregando EPIs...</p>
          </div>
        ) : (
          <select
            value={selectedEquipmentId}
            onChange={(e) => handleEquipmentSelect(e.target.value)}
            className="flex items-center justify-between transition-colors shadow-sm text-base py-1 px-3 bg-transparent border-input border rounded-md w-full h-9 max-w-xs md:text-sm focus:outline-none mb-4"
            required
          >
            <option value="">Selecione um EPI</option>
            {equipmentList.map((equipment) => (
              <option key={equipment.id} value={equipment.id}>
                {equipment.ca} - {equipment.description}
              </option>
            ))}
          </select>
        )}

        {selectedEquipment && (
          <div className="mb-4 p-3 bg-gray-50 rounded-md border">
            <p className="text-sm font-medium text-gray-700">EPI Selecionado:</p>
            <p className="text-sm text-gray-600">C.A.: {selectedEquipment.ca}</p>
            <p className="text-sm text-gray-600">Descrição: {selectedEquipment.description}</p>
            <p className="text-sm text-gray-600">Tipo de Proteção: {selectedEquipment.protectionType || 'Não especificado'}</p>
          </div>
        )}

        <label className="block font-medium text-sm mb-2">Quantidade</label>
        <input
          type="number"
          value={quantidade}
          onChange={(e) => setQuantidade(e.target.value)}
          className="flex items-center justify-between transition-colors shadow-sm text-base py-1 px-3 bg-transparent border-input border rounded-md w-full h-9 max-w-xs md:text-sm focus:outline-none mb-4"
          required
          placeholder="Digite a quantidade"
        />

        <label className="block font-medium text-sm mb-2">
          Tipo de Movimentação
        </label>
        <div className="flex items-center space-x-4 mb-4">
          <div>
            <input
              type="radio"
              id="entrega"
              name="movimentacao"
              checked={tipoMovimentacao === "entrega"}
              onChange={() => setTipoMovimentacao("entrega")}
              className="text-[#257738] focus:ring-[#257738]"
            />
            <label htmlFor="entrega" className="block font-medium text-sm mb-2">
              Entrega
            </label>
          </div>
          <div>
            <input
              type="radio"
              id="devolucao"
              name="movimentacao"
              checked={tipoMovimentacao === "devolucao"}
              onChange={() => setTipoMovimentacao("devolucao")}
              className="text-[#257738] focus:ring-[#257738]"
            />
            <label htmlFor="devolucao" className="block font-medium text-sm mb-2">
              Devolução
            </label>
          </div>
        </div>

        <label className="block font-medium text-sm mb-2">Data</label>
        <input
          type="date"
          value={data}
          onChange={(e) => setData(e.target.value)}
          className="flex items-center justify-between transition-colors shadow-sm text-base py-1 px-3 bg-transparent border-input border rounded-md w-full h-9 max-w-xs md:text-sm focus:outline-none mb-4"
                  required
        />

        {tipoMovimentacao === "entrega" && (
          <div>
            <label className="block font-medium text-sm mb-2">
              Próxima Reposição
            </label>
            <input
              type="date"
              value={proximaReposicao}
              onChange={(e) => setProximaReposicao(e.target.value)}
              className="flex items-center justify-between transition-colors shadow-sm text-base py-1 px-3 bg-transparent border-input border rounded-md w-full h-9 max-w-xs md:text-sm focus:outline-none mb-4"
                  required
              placeholder="Digite a data da próxima reposição"
            />
          </div>
        )}

        {/* Seletor de tipo de assinatura */}
        <div className="mb-4">
          <label className="block font-medium text-sm mb-2">Tipo de Assinatura</label>
          <div className="flex items-center space-x-4 mb-2">
            <div>
              <input
                type="radio"
                id="enhanced"
                name="signatureType"
                checked={useEnhancedSignature}
                onChange={() => handleSignatureTypeChange(true)}
                className="text-[#257738] focus:ring-[#257738]"
              />
              <label htmlFor="enhanced" className="ml-2 text-sm">
                Assinatura Avançada (Recomendado)
              </label>
            </div>
            <div>
              <input
                type="radio"
                id="traditional"
                name="signatureType"
                checked={!useEnhancedSignature}
                onChange={() => handleSignatureTypeChange(false)}
                className="text-[#257738] focus:ring-[#257738]"
              />
              <label htmlFor="traditional" className="ml-2 text-sm">
                Assinatura Tradicional
              </label>
            </div>
          </div>
          <p className="text-xs text-gray-500">
            {useEnhancedSignature
              ? "Inclui timestamp, geolocalização e verificação de integridade"
              : "Assinatura básica sem recursos avançados"
            }
          </p>
        </div>

        {/* Status da assinatura */}
        {(assinatura || enhancedSignatureData) && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
            <p className="text-sm text-green-700 font-medium">
              ✅ Assinatura capturada
              {enhancedSignatureData && (
                <span className="ml-2 text-xs">
                  (Assinatura Digital Avançada)
                </span>
              )}
            </p>
          </div>
        )}

        <button
          onClick={handleOpenSignaturePad}
          className="w-full transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer mb-4"
        >
          {useEnhancedSignature ? "Assinatura Avançada" : "Pegar assinatura do colaborador"}
        </button>

        <div className="flex items-center justify-end">
          <button
            onClick={handleClear}
            button className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap- justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#ced4da] mr-2"
          >
            Limpar
          </button>
          <button
            onClick={onClose}
            button className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap- justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#ced4da] mr-2"
          >
            Fechar
          </button>
          <button
            onClick={handleSave}
            button className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap- justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#ced4da]"
          >
            Salvar
          </button>
        </div>
      </div>

      {showSignaturePad && (
        <div className="fixed inset-0 bg-gray-700 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h2 className="mb-4 font-semibold text-[#09090b] text-lg">
              {useEnhancedSignature ? "Assinatura Digital Avançada" : "Assinatura do Colaborador"}
            </h2>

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
              <>
                <SignatureCanvas
                  penColor="black"
                  canvasProps={{
                    width: 365,
                    height: 300,
                    className: "border rounded-md border-gray-300",
                  }}
                  ref={(ref) => setSignaturePadRef(ref)}
                />

                <div className="flex items-center justify-end mt-4 space-x-2">
                  <button
                    onClick={handleClearSignature}
                    className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md hover:bg-gray-50"
                  >
                    Limpar
                  </button>
                  <button
                    onClick={handleCloseSignaturePad}
                    className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md hover:bg-gray-50"
                  >
                    Fechar
                  </button>
                  <button
                    onClick={handleConfirmSignature}
                    className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    Confirmar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

RegisterEpiDeliveryForm.propTypes = {
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  employeeId: PropTypes.string.isRequired,
  registeredBy: PropTypes.string.isRequired,
};

export default RegisterEpiDeliveryForm;
