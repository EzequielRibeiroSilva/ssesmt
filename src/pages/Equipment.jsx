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
                    ? 'bg-green-800 text-white border-green-800 hover:bg-green-700'
                    : ' border-gray-300 cursor-not-allowed'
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
            <div className="rounded-md border">
              <table className="w-full">
                <thead>
                  <tr className="border-b transition-colors hover:bg-muted/50">
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      <input
                        type="checkbox"
                        onChange={toggleSelectAll}
                        checked={selectedEquipments.length === filteredEquipments.length && filteredEquipments.length > 0}
                        className="h-4 w-4"
                      />
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">C.A.</th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Descrição do EPI</th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Tipo de Proteção</th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEquipments.length > 0 ? (
                    filteredEquipments.map((equipment) => (
                      <tr key={equipment.id} className="border-b transition-colors hover:bg-muted/50">
                        <td className="p-4 align-middle">
                          <input
                            type="checkbox"
                            onChange={() => toggleSelectEquipment(equipment.id)}
                            checked={selectedEquipments.includes(equipment.id)}
                            className="h-4 w-4"
                          />
                        </td>
                        <td className="p-4 align-middle no-capitalize font-medium">
                          {equipment.ca}
                        </td>
                        <td className="p-4 align-middle font-medium">
                          {equipment.description}
                        </td>
                        <td className="p-4 align-middle">
                          {equipment.protectionType || 'Não especificado'}
                        </td>
                        <td className="p-4 align-middle">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => handleOpenEditForm(equipment)}
                              className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800 hover:bg-green-200 transition-colors"
                            >
                              Editar
                            </button>
                            <button
                              onClick={() => handleDeleteEquipment(equipment.id)}
                              className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800 hover:bg-green-200 transition-colors"
                            >
                              Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="p-4 text-center">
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
