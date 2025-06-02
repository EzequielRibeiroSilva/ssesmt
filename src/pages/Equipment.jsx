import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import Header from "../components/Header";
import SearchBar from "../components/SearchBar";
import AddEquipmentForm from "../components/AddEquipmentForm";
import EditEquipmentForm from "../components/EditEquipmentForm";
import { getEquipments, deleteEquipment } from "../services/equipmentService";

const Equipment = () => {
  const { user } = useContext(AuthContext);
  const [equipments, setEquipments] = useState([]);
  const [filteredEquipments, setFilteredEquipments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [isEditFormOpen, setIsEditFormOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({});
  const [selectedEquipments, setSelectedEquipments] = useState([]);

  // Buscar EPIs da empresa
  const fetchEquipments = async () => {
    try {
      setLoading(true);
      const data = await getEquipments();
      console.log("EPIs carregados:", data);
      setEquipments(data);
      setFilteredEquipments(data);
    } catch (error) {
      console.error("Erro ao carregar EPIs:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEquipments();
  }, []);

  // Busca
  const handleSearch = (searchTerm) => {
    if (!searchTerm.trim()) {
      setFilteredEquipments(equipments);
      return;
    }

    const filtered = equipments.filter((equipment) =>
      equipment.ca.toLowerCase().includes(searchTerm.toLowerCase()) ||
      equipment.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      equipment.protectionType.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredEquipments(filtered);
  };

  // Formulário de adição
  const handleOpenAddForm = () => {
    setIsAddFormOpen(true);
  };

  const handleCloseAddForm = () => {
    setIsAddFormOpen(false);
  };

  const handleSaveAddForm = async (formData) => {
    console.log("Novo EPI cadastrado:", formData);
    await fetchEquipments(); // Recarrega a lista
    setIsAddFormOpen(false);
  };

  // Formulário de edição
  const handleOpenEditForm = (equipment) => {
    setEditFormData({
      id: equipment.id,
      ca: equipment.ca,
      description: equipment.description,
      protectionType: equipment.protectionType,
    });
    setIsEditFormOpen(true);
  };

  const handleCloseEditForm = () => {
    setIsEditFormOpen(false);
    setEditFormData({});
  };

  const handleSaveEditForm = async (formData) => {
    console.log("EPI editado:", formData);
    await fetchEquipments(); // Recarrega a lista
    setIsEditFormOpen(false);
    setEditFormData({});
  };

  // Seleção de EPIs
  const toggleSelectEquipment = (equipmentId) => {
    setSelectedEquipments(prev =>
      prev.includes(equipmentId)
        ? prev.filter(id => id !== equipmentId)
        : [...prev, equipmentId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedEquipments.length === filteredEquipments.length) {
      setSelectedEquipments([]);
    } else {
      setSelectedEquipments(filteredEquipments.map(eq => eq.id));
    }
  };

  // Excluir EPI
  const handleDeleteEquipment = async (equipmentId) => {
    if (window.confirm("Tem certeza que deseja excluir este EPI?")) {
      try {
        await deleteEquipment(equipmentId);
        await fetchEquipments(); // Recarrega a lista
        console.log("EPI excluído com sucesso");
      } catch (error) {
        console.error("Erro ao excluir EPI:", error);
        alert("Erro ao excluir EPI. Tente novamente.");
      }
    }
  };

  // Excluir múltiplos EPIs
  const handleDeleteSelected = async () => {
    if (selectedEquipments.length === 0) return;
    
    if (window.confirm(`Tem certeza que deseja excluir ${selectedEquipments.length} EPI(s) selecionado(s)?`)) {
      try {
        await Promise.all(selectedEquipments.map(id => deleteEquipment(id)));
        await fetchEquipments(); // Recarrega a lista
        setSelectedEquipments([]);
        console.log("EPIs excluídos com sucesso");
      } catch (error) {
        console.error("Erro ao excluir EPIs:", error);
        alert("Erro ao excluir EPIs. Tente novamente.");
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Carregando EPIs...</p>
      </div>
    );
  }

  return (
    <>
      <section>
        <Header />
      </section>

      <section className="mt-28">
        <section className="max-w-[1366px] mx-auto bg-gray- md:bg-white lg:bg-white xl:bg-white">
          {/* Cabeçalho */}
          <section className="flex items-center justify-between">
            <h1 className="font-semibold text-[#09090b] flex items-center">
              <span className="font-semibold text-[#09090b] mr-2">{filteredEquipments.length}</span>
              EPIs Cadastrados
            </h1>
            <div className="flex items-center justify-between">
              <SearchBar
                onSearch={handleSearch}
                placeholder="Pesquise um EPI"
              />
              <button
                onClick={handleDeleteSelected}
                disabled={selectedEquipments.length === 0}
                className={`transition-colors shadow-sm text-sm py-2 px-4 border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer mr-2 ${
                  selectedEquipments.length > 0
                    ? 'bg-red-600 text-white border-red-600 hover:bg-red-700'
                    : 'bg-gray-100 text-gray-400 border-gray-300 cursor-not-allowed'
                }`}
              >
                <span className="font-semibold">
                  Excluir ({selectedEquipments.length})
                </span>
              </button>
              <button
                onClick={handleOpenAddForm}
                className="transition-colors shadow-sm text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#FAFAFA]"
              >
                <span className="font-semibold text-[#09090b]">Cadastrar EPI</span>
              </button>
            </div>
          </section>

          {/* Tabela */}
          <section className="mt-6">
            <div className="overflow-x-auto">
              <table className="min-w-full bg-white border border-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left whitespace-nowrap py-4 hidden md:table-cell">
                      <input
                        type="checkbox"
                        onChange={toggleSelectAll}
                        checked={selectedEquipments.length === filteredEquipments.length && filteredEquipments.length > 0}
                        className="h-4 w-4 mt-2 ml-2"
                      />
                    </th>
                    <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-semibold text-gray-500">C.A.</th>
                    <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-semibold text-gray-500">Descrição do EPI</th>
                    <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-semibold text-gray-500">Tipo de Proteção</th>
                    <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-semibold text-gray-500">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredEquipments.length > 0 ? (
                    filteredEquipments.map((equipment) => (
                      <tr key={equipment.id} className="cursor-pointer hover:bg-[#FAFAFA]">
                        <td className="py-2 pl-2">
                          <input
                            type="checkbox"
                            onChange={() => toggleSelectEquipment(equipment.id)}
                            checked={selectedEquipments.includes(equipment.id)}
                            className="h-4 w-4 mt-2 ml-2"
                          />
                        </td>
                        <td className="text-left whitespace-nowrap py-4 font-semibold text-[#09090b]">
                          {equipment.ca}
                        </td>
                        <td className="text-left whitespace-nowrap py-4 font-semibold text-[#09090b]">
                          {equipment.description}
                        </td>
                        <td className="text-left whitespace-nowrap py-4 font-semibold text-gray-500">
                          {equipment.protectionType || 'Não especificado'}
                        </td>
                        <td className="text-left whitespace-nowrap py-4">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => handleOpenEditForm(equipment)}
                              className="text-blue-600 hover:text-blue-800 font-medium"
                            >
                              Editar
                            </button>
                            <button
                              onClick={() => handleDeleteEquipment(equipment.id)}
                              className="text-red-600 hover:text-red-800 font-medium"
                            >
                              Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="text-center py-8">
                        <div className="flex flex-col items-center space-y-2">
                          <span className="text-lg font-medium text-gray-600">
                            Nenhum EPI cadastrado
                          </span>
                          <span className="text-sm text-gray-500">
                            Clique em "Cadastrar EPI" para adicionar o primeiro EPI
                          </span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </section>
      </section>

      {/* Modal de Cadastro */}
      {isAddFormOpen && (
        <AddEquipmentForm
          onClose={handleCloseAddForm}
          onSave={handleSaveAddForm}
        />
      )}

      {/* Modal de Edição */}
      {isEditFormOpen && (
        <EditEquipmentForm
          isOpen={isEditFormOpen}
          onClose={handleCloseEditForm}
          onSave={handleSaveEditForm}
          formData={editFormData}
          setFormData={setEditFormData}
        />
      )}
    </>
  );
};

export default Equipment;
