// components/EditCollaboratorForm.jsx
import PropTypes from "prop-types";

const EditCollaboratorForm = ({
  isOpen,
  onClose,
  onSave,
  formData,
  setFormData,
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
    <div className=" fixed inset-0 bg-gray-700 bg-opacity-20  flex items-center justify-center z-50">

      <div className="bg-white rounded-md p-8 w-[380px]">

        <h2 className="mb-4 font-semibold text-[#09090b]">
          Editar Colaborador
        </h2>

        <form onSubmit={onSave}>
          {/* Campo de Status */}
          <div className="mb-4">
            <label className="block font-medium text-sm mb-2">Status:</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleInputChange}
              className="flex items-center justify-between transition-colors shadow-sm text-base py-1 px-3 bg-transparent border-input border rounded-md w-full h-9 max-w-xs md:text-sm"
              required
            >
              <option value="ativo">Ativo</option>
              <option value="afastado">Afastado</option>
              <option value="desligado">Desligado</option>
            </select>
          </div>

          {/* Campo de Setor */}
          <div className="mb-4">
            <label className="block font-medium text-sm mb-2">Setor:</label>
            <input
              type="text"
              name="setor"
              value={formData.setor}
              onChange={handleInputChange}
              className="flex items-center justify-between transition-colors shadow-sm text-base py-1 px-3 bg-transparent border-input border rounded-md w-full h-9 max-w-xs md:text-sm focus:outline-none"
              required
            />
          </div>

          {/* Campo de Função */}
          <div className="mb-4">
            <label className="block font-medium text-sm mb-2">Função:</label>
            <input
              type="text"
              name="funcao"
              value={formData.funcao}
              onChange={handleInputChange}
              className="flex items-center justify-between transition-colors shadow-sm text-base py-1 px-3 bg-transparent border-input border rounded-md w-full h-9 max-w-xs md:text-sm focus:outline-none"
              required
            />
          </div>

          {/* Botões */}
          <div className="flex justify-end ">
            <button
              type="button"
              onClick={onClose}
              className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer mr-2 hover:bg-[#ced4da]"
            >
              Fechar
            </button>
            <button
              type="submit"
              className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#ced4da]"
            >
              Salvar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

EditCollaboratorForm.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  formData: PropTypes.object.isRequired,
  setFormData: PropTypes.func.isRequired,
};

export default EditCollaboratorForm;