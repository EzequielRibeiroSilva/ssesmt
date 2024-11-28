import PropTypes from "prop-types";
import { useState } from "react";
import { doc, addDoc, collection } from "firebase/firestore";
import { db } from "../firebase-config";
import SignatureCanvas from "react-signature-canvas";

const RegisterEpiDeliveryForm = ({ onClose, onSave, employeeId, registeredBy }) => {
  const [ca, setCa] = useState("");
  const [quantidade, setQuantidade] = useState("");
  const [descricao, setDescricao] = useState("");
  const [tipoMovimentacao, setTipoMovimentacao] = useState("entrega");
  const [data, setData] = useState("");
  const [proximaReposicao, setProximaReposicao] = useState("");
  const [assinatura, setAssinatura] = useState(null);
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [signaturePadRef, setSignaturePadRef] = useState(null);

  const handleClear = () => {
    setCa("");
    setQuantidade("");
    setDescricao("");
    setTipoMovimentacao("entrega");
    setData("");
    setProximaReposicao("");
    setAssinatura(null);
    console.log("Campos do formulário foram limpos.");
  };

  const saveToFirestore = async (formData) => {
    if (!employeeId) {
        console.error("Erro: employeeId está indefinido.");
        alert("Erro ao salvar os dados. ID do colaborador não encontrado.");
        return;
    }

    try {
        console.log("Preparando dados para salvar no Firestore...");
        const firestoreData = {
            employeeId,
            deliveryDate: formData.data ? new Date(formData.data) : null,
            equipmentCA: formData.ca,
            quantity: parseInt(formData.quantidade, 10),
            description: formData.descricao,
            nextReplacement: formData.proximaReposicao
                ? new Date(formData.proximaReposicao)
                : null,
            returnDate:
                formData.tipoMovimentacao === "devolucao"
                    ? new Date(formData.data)
                    : null,
            signature: formData.assinatura,
            deliveryType: formData.tipoMovimentacao,
            registeredBy,
            status: formData.tipoMovimentacao === "entrega" ? "pendente" : "resolvido", // Adiciona o campo status
        };

        console.log("Dados formatados para Firestore:", firestoreData);

        const docRef = await addDoc(collection(db, "equipmentDeliveries"), firestoreData);

        console.log("Dados salvos com sucesso no Firestore com ID:", docRef.id);
    } catch (error) {
        console.error("Erro ao salvar no Firestore:", error);
        alert("Erro ao salvar os dados. Por favor, tente novamente.");
    }
};

  

  const handleSave = async () => {
    const formData = {
      ca,
      quantidade,
      descricao,
      tipoMovimentacao,
      data,
      proximaReposicao: tipoMovimentacao === "entrega" ? proximaReposicao : null,
      assinatura,
    };

    console.log("Dados capturados pelo formulário:", formData);

    // Verifica campos obrigatórios antes de salvar
    if (!formData.ca || !formData.quantidade || !formData.descricao || !formData.data || !formData.assinatura) {
      alert("Por favor, preencha todos os campos obrigatórios e forneça a assinatura.");
      console.log("Formulário incompleto:", formData);
      return;
    }

    // Salvar no Firestore
    await saveToFirestore(formData);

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
    <div className="fixed inset-0 bg-gray-700 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white p-8 w-[400px]">
        <h2 className="text-1xl font-bold mb-4 text-[#257738]">Registrar Entrega de EPI</h2>

        <label className="block text-sm mb-2">C.A</label>
        <input
          type="text"
          value={ca}
          onChange={(e) => setCa(e.target.value)}
          className="border-2 border-[#257738] w-full p-3 text-sm focus:outline-none focus:border-[#257738] focus:ring-0"
                  required
          placeholder="Digite o C.A do equipamento"
        />

        <label className="block text-sm mb-2">Quantidade</label>
        <input
          type="number"
          value={quantidade}
          onChange={(e) => setQuantidade(e.target.value)}
          className="border-2 border-[#257738] w-full p-3 text-sm focus:outline-none focus:border-[#257738] focus:ring-0"
                  required
          placeholder="Digite a quantidade"
        />

        <label className="block text-sm mb-2">Descrição</label>
        <input
          type="text"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          className="border-2 border-[#257738] w-full p-3 text-sm focus:outline-none focus:border-[#257738] focus:ring-0"
                  required
          placeholder="Descrição do equipamento"
        />

        <label className="block text-sm mb-2">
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
            <label htmlFor="entrega" className="block text-sm mb-2">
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
            <label htmlFor="devolucao" className="block text-sm mb-2">
              Devolução
            </label>
          </div>
        </div>

        <label className="block text-sm mb-2">Data</label>
        <input
          type="date"
          value={data}
          onChange={(e) => setData(e.target.value)}
          className="border-2 border-[#257738] w-full p-3 text-sm focus:outline-none focus:border-[#257738] focus:ring-0"
                  required
        />

        {tipoMovimentacao === "entrega" && (
          <div>
            <label className="block text-sm mb-2">
              Próxima Reposição
            </label>
            <input
              type="date"
              value={proximaReposicao}
              onChange={(e) => setProximaReposicao(e.target.value)}
              className="border-2 border-[#257738] w-full p-3 text-sm focus:outline-none focus:border-[#257738] focus:ring-0"
                  required
              placeholder="Digite a data da próxima reposição"
            />
          </div>
        )}

        <button
          onClick={handleOpenSignaturePad}
          className="button_slide slide_down w-full flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
        >
          Pegar assinatura do colaborador
        </button>

        <div className="flex items-center justify-between">
          <button
            onClick={handleClear}
            className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
          >
            Limpar
          </button>
          <button
            onClick={onClose}
            className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
          >
            Fechar
          </button>
          <button
            onClick={handleSave}
            className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
          >
            Salvar
          </button>
        </div>
      </div>

      {showSignaturePad && (
        <div className="fixed inset-0 bg-gray-700 bg-opacity-5 flex items-center justify-center z-50">
          <div className="bg-white p-4 shadow-md w-[400px] h-[712px]">
            <h2 className="text-lg font-semibold text-gray-800 text-center">
              Assinatura do Colaborador
            </h2>
            <SignatureCanvas
              penColor="black"
              canvasProps={{
                width: 365,
                height: 570,
                className: "border border-gray-600 border-r-8", // Adiciona borda direita mais grossa
              }}
              ref={(ref) => setSignaturePadRef(ref)}
            />
            <div className="flex items-center justify-end">
              <button
                onClick={handleClearSignature}
                className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
              >
                Limpar
              </button>
              <button
                onClick={handleCloseSignaturePad}
                className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
              >
                Fechar
              </button>
              <button
                onClick={handleConfirmSignature}
                className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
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
