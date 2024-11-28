import PropTypes from "prop-types";

const AddCollaboratorForm = ({
  isOpen,
  onClose,
  onSave,
  formData,
  setFormData,
  clearForm,
}) => {
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-700 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white p-8 w-[400px]">
        <h2 className="text-1xl font-bold mb-4 text-[#257738]">
          Adicionar Colaborador
        </h2>
        <form onSubmit={onSave}>
          {/* Campos do formulário */}
          <div className="mb-4">
            <label className="block text-sm mb-2">Nome:</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className="border-2 border-[#257738] w-full p-3 text-sm focus:outline-none focus:border-[#257738] focus:ring-0"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm mb-2">Matrícula:</label>
            <input
              type="text"
              name="matricula"
              value={formData.matricula}
              onChange={handleInputChange}
              className="border-2 border-[#257738] w-full p-3 text-sm focus:outline-none focus:border-[#257738] focus:ring-0"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm mb-2">Status:</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleInputChange}
              className="border-2 border-[#257738] w-full p-3 text-sm focus:outline-none focus:border-[#257738] focus:ring-0"
              required
            >
              <option value="Ativo">Ativo</option>
              <option value="Afastado">Afastado</option>
              <option value="Desligado">Desligado</option>
            </select>
          </div>
          <div className="mb-4">
            <label className="block text-sm mb-2">Setor:</label>
            <input
              type="text"
              name="setor"
              value={formData.setor}
              onChange={handleInputChange}
              className="border-2 border-[#257738] w-full p-3 text-sm focus:outline-none focus:border-[#257738] focus:ring-0"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm mb-2">Função:</label>
            <input
              type="text"
              name="funcao"
              value={formData.funcao}
              onChange={handleInputChange}
              className="border-2 border-[#257738] w-full p-3 text-sm focus:outline-none focus:border-[#257738] focus:ring-0"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block text-sm mb-2">Admissão:</label>
            <input
              type="date"
              name="admissao"
              value={formData.admissao}
              onChange={handleInputChange}
              className="border-2 border-[#257738] w-full p-3 text-sm focus:outline-none focus:border-[#257738] focus:ring-0"
              required
            />
          </div>
          <div className="flex justify-end space-x-4">
            <button
              type="button"
              onClick={clearForm}
              className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={onClose}
              className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
            >
              Fechar
            </button>
            <button
              type="submit"
              className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
            >
              Salvar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

AddCollaboratorForm.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  formData: PropTypes.object.isRequired,
  setFormData: PropTypes.func.isRequired,
  clearForm: PropTypes.func.isRequired,
};

export default AddCollaboratorForm;
