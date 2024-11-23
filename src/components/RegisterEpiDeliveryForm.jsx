import PropTypes from "prop-types";
import { useState } from "react";
import SignatureCanvas from "react-signature-canvas";

const RegisterEpiDeliveryForm = ({ onClose, onSave }) => {
  const [ca, setCa] = useState("");
  const [quantidade, setQuantidade] = useState("");
  const [descricao, setDescricao] = useState("");
  const [tipoMovimentacao, setTipoMovimentacao] = useState("entrega");
  const [data, setData] = useState("");
  const [proximaReposicao, setProximaReposicao] = useState("");
  const [assinatura, setAssinatura] = useState(null);
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [signaturePadRef, setSignaturePadRef] = useState(null);

  // Função para limpar todos os campos do formulário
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

  // Função para salvar os dados e exibir no console
  const handleSave = () => {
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

    // Chama a função onSave com os dados capturados
    onSave(formData);
  };

  // Funções para manipular o modal de assinatura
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
    } else {
      alert("Por favor, forneça a assinatura antes de confirmar.");
    }
  };

  return (
    <div className="fixed top-0 left-0 w-full h-full flex items-center justify-center bg-gray-700 bg-opacity-50 z-50">
      <div className="w-[356px] border bg-white p-8 rounded-md shadow-md relative">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Registrar Entrega de EPI</h2>

        {/* Campo C.A */}
        <label className="block text-sm font-medium leading-6 text-gray-900 mb-1">C.A</label>
        <input
          type="text"
          value={ca}
          onChange={(e) => setCa(e.target.value)}
          className="block w-full rounded-md border py-1.5 pl-2 text-gray-900 shadow-sm mb-4"
          placeholder="Digite o C.A do equipamento"
        />

        {/* Campo Quantidade */}
        <label className="block text-sm font-medium leading-6 text-gray-900 mb-1">Quantidade</label>
        <input
          type="number"
          value={quantidade}
          onChange={(e) => setQuantidade(e.target.value)}
          className="block w-full rounded-md border py-1.5 pl-2 text-gray-900 shadow-sm mb-4"
          placeholder="Digite a quantidade"
        />

        {/* Campo Descrição */}
        <label className="block text-sm font-medium leading-6 text-gray-900 mb-1">Descrição</label>
        <input
          type="text"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          className="block w-full rounded-md border py-1.5 pl-2 text-gray-900 shadow-sm mb-4"
          placeholder="Descrição do equipamento"
        />

        {/* Tipo de Movimentação */}
        <label className="block text-sm font-medium leading-6 text-gray-900 mb-1">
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
            <label htmlFor="entrega" className="ml-2 text-sm text-gray-900">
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
            <label htmlFor="devolucao" className="ml-2 text-sm text-gray-900">
              Devolução
            </label>
          </div>
        </div>

        {/* Campo Data */}
        <label className="block text-sm font-medium leading-6 text-gray-900 mb-1">Data</label>
        <input
          type="date"
          value={data}
          onChange={(e) => setData(e.target.value)}
          className="block w-full rounded-md border py-1.5 pl-2 text-gray-900 shadow-sm mb-4"
        />

        {/* Próxima Reposição (somente para Entrega) */}
        {tipoMovimentacao === "entrega" && (
          <div>
            <label className="block text-sm font-medium leading-6 text-gray-900 mb-1">
              Próxima Reposição
            </label>
            <input
              type="date"
              value={proximaReposicao}
              onChange={(e) => setProximaReposicao(e.target.value)}
              className="block w-full rounded-md border py-1.5 pl-2 text-gray-900 shadow-sm mb-4"
              placeholder="Digite a data da próxima reposição"
            />
          </div>
        )}

        {/* Botão para abrir o modal de assinatura */}
        <button
          onClick={handleOpenSignaturePad}
          className="w-full p-2 mb-4 rounded-lg text-sm bg-[#E7F8F4] text-[#257738]"
        >
          Pegar assinatura do colaborador
        </button>

        {/* Botões de ação */}
        <div className="flex justify-end">
          <button
            onClick={handleClear}
            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md text-sm mr-2"
          >
            Limpar
          </button>
          <button
            onClick={onClose}
            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md text-sm mr-2"
          >
            Fechar
          </button>
          <button
            onClick={handleSave}
            className="bg-[#E7F8F4] text-[#257738] px-4 py-2 rounded-md text-sm"
          >
            Salvar
          </button>
        </div>
      </div>

      {/* Modal de Assinatura */}
      {showSignaturePad && (
        <div className="fixed top-0 left-0 w-full h-full flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white p-4 rounded-md shadow-md w-11/12 max-w-md">
            <h2 className="text-lg font-semibold text-gray-800 mb-2 text-center">
              Assinatura do Colaborador
            </h2>
            <SignatureCanvas
              penColor="black"
              canvasProps={{ width: 500, height: 200, className: "border" }}
              ref={(ref) => setSignaturePadRef(ref)}
            />
            <div className="flex justify-end mt-4">
              <button
                onClick={handleClearSignature}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md text-sm mr-2"
              >
                Limpar
              </button>
              <button
                onClick={handleCloseSignaturePad}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md text-sm mr-2"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmSignature}
                className="bg-[#E7F8F4] text-[#257738] px-4 py-2 rounded-md text-sm"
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
};

export default RegisterEpiDeliveryForm;
