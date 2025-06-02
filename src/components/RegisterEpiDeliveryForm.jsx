import PropTypes from "prop-types";
import { useState, useEffect } from "react";
import { createDelivery, getAllEquipment } from "../services/epi.service";
import SignatureCanvas from "react-signature-canvas";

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
        alert("Erro ao carregar lista de EPIs. Tente novamente.");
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
        alert("Erro ao salvar os dados. ID do colaborador não encontrado.");
        return;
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
    } catch (error) {
        console.error("Erro ao salvar na API:", error);
        alert("Erro ao salvar os dados. Por favor, tente novamente.");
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
    if (!formData.selectedEquipmentId || !formData.quantidade || !formData.data || !formData.assinatura) {
      alert("Por favor, preencha todos os campos obrigatórios e forneça a assinatura.");
      console.log("Formulário incompleto:", formData);
      return;
    }

    // Salvar na API
    await saveToAPI(formData);

    // Passar os dados para o componente pai (caso necessário)
    onSave(formData);

    // Fechar o formulário
    onClose();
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
      alert("Por favor, forneça a assinatura antes de confirmar.");
    }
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

        <button
          onClick={handleOpenSignaturePad}
          className="w-full transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer mb-4"
        >
          Pegar assinatura do colaborador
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
        <div className="fixed inset-0 bg-gray-700 bg-opacity-0  flex items-center justify-center z-50">
          <div className="bg-white p-4 rounded-md shadow-md w-[400px] h-[712px]">
            <h2 className="mb-4 font-semibold text-[#09090b]">
              Assinatura do Colaborador
            </h2>
            <SignatureCanvas
              penColor="black"
              canvasProps={{
                width: 365,
                height: 570,
                className: "border rounded-md border-gray-600 border-r-8", // Adiciona borda direita mais grossa
              }}
              ref={(ref) => setSignaturePadRef(ref)}
            />


            <div className="flex items-center justify-end mt-4">
              <button
                onClick={handleClearSignature}
                button className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap- justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#ced4da] mr-2"
              >
                Limpar
              </button>
              <button
                onClick={handleCloseSignaturePad}
                button className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap- justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#ced4da] mr-2"
              >
                Fechar
              </button>
              <button
                onClick={handleConfirmSignature}
                button className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap- justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#ced4da]"
              >
                Confirmar
              </button>
            </div>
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
