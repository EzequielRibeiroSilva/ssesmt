import React, { useState, useEffect } from "react";
import { updateEquipment } from "../services/equipmentService";
import { toast } from "sonner";

const EditEquipmentForm = ({ isOpen, onClose, onSave, formData, setFormData }) => {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Opções de tipos de proteção
  const protectionTypes = [
    "Proteção da cabeça",
    "Proteção auditiva",
    "Proteção ocular e facial",
    "Proteção respiratória",
    "Proteção das mãos e braços",
    "Proteção dos pés e pernas",
    "Proteção do tronco",
    "Proteção do corpo inteiro",
    "Proteção contra quedas",
    "Outros"
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Limpa erro do campo quando usuário digita
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ""
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.ca?.trim()) {
      newErrors.ca = "C.A. é obrigatório";
    }

    if (!formData.description?.trim()) {
      newErrors.description = "Descrição do EPI é obrigatória";
    }

    if (!formData.protectionType?.trim()) {
      newErrors.protectionType = "Tipo de Proteção é obrigatório";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const updatedEquipment = await updateEquipment(formData.id, {
        ca: formData.ca,
        description: formData.description,
        protectionType: formData.protectionType,
      });
      console.log("EPI atualizado com sucesso:", updatedEquipment);
      toast.success("EPI atualizado com sucesso!");
      onSave(updatedEquipment);
    } catch (error) {
      console.error("Erro ao atualizar EPI:", error);
      toast.error("Erro ao atualizar EPI. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Editar EPI</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* C.A. */}
          <div>
            <label htmlFor="ca" className="block text-sm font-medium text-gray-700 mb-1">
              C.A. (Certificado de Aprovação) *
            </label>
            <input
              type="text"
              id="ca"
              name="ca"
              value={formData.ca || ""}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.ca ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Ex: 12345"
            />
            {errors.ca && <p className="text-red-500 text-xs mt-1">{errors.ca}</p>}
          </div>

          {/* Descrição */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Descrição do EPI *
            </label>
            <input
              type="text"
              id="description"
              name="description"
              value={formData.description || ""}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.description ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Ex: Capacete de Segurança Branco"
            />
            {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
          </div>

          {/* Tipo de Proteção */}
          <div>
            <label htmlFor="protectionType" className="block text-sm font-medium text-gray-700 mb-1">
              Tipo de Proteção *
            </label>
            <select
              id="protectionType"
              name="protectionType"
              value={formData.protectionType || ""}
              onChange={handleChange}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.protectionType ? 'border-red-500' : 'border-gray-300'
              }`}
            >
              <option value="">Selecione o tipo de proteção</option>
              {protectionTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {errors.protectionType && <p className="text-red-500 text-xs mt-1">{errors.protectionType}</p>}
          </div>

          {/* Botões */}
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Salvando..." : "Salvar Alterações"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditEquipmentForm;
