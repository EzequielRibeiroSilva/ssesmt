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
    <div className="fixed inset-0 bg-gray-700 bg-opacity-20  flex items-center justify-center z-50">

      <div className="bg-white rounded-md p-8 w-[380px]">

        <h2 className="mb-4 font-semibold text-[#09090b]">
          Adicionar Colaborador
        </h2>

        <form onSubmit={onSave}>
          {/* Campos do formulário */}
          <div className="mb-4">
            <label className="block mb-2">Nome:</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              className="w-full"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block mb-2">Matrícula:</label>
            <input
              type="text"
              name="matricula"
              value={formData.matricula}
              onChange={handleInputChange}
              className="w-full"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block mb-2">Status:</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleInputChange}
              className="w-full"
              required
            >
              <option value="ativo">Ativo</option>
              <option value="afastado">Afastado</option>
              <option value="desligado">Desligado</option>
            </select>
          </div>
          <div className="mb-4">
            <label className="block mb-2">Setor:</label>
            <input
              type="text"
              name="setor"
              value={formData.setor}
              onChange={handleInputChange}
              className="w-full"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block mb-2">Função:</label>
            <input
              type="text"
              name="funcao"
              value={formData.funcao}
              onChange={handleInputChange}
              className="w-full"
              required
            />
          </div>
          <div className="mb-4">
            <label className="block mb-2">Admissão:</label>
            <input
              type="date"
              name="admissao"
              value={formData.admissao}
              onChange={handleInputChange}
              className="w-full"
              required
            />
          </div>
          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={clearForm}
              className="px-4 py-2 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200"
            >
              Fechar
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-green-800 text-white border border-green-800 rounded-md hover:bg-green-700"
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
