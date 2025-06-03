import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom"; // Importar useNavigate para redirecionamento
import { useAuth } from "../context/AuthContext";
import { useUnit } from "../context/UnitContext";
import { getAllEmployees, createEmployee } from "../services/employee.service";

// components
import Header from "../components/Header";
import AddCollaboratorForm from "../components/AddCollaboratorForm"; // Import do novo componente
import SearchBar from "../components/SearchBar";
import Filters from "../components/Filters";

// icons
// Removidos: FileText, FolderOpen (não são mais necessários)

const Employees = () => {
  const { user } = useAuth(); // Recupera o usuário autenticado
  const { selectedUnit, isMultiUnit } = useUnit(); // Recupera a unidade selecionada
  const [isFormOpen, setIsFormOpen] = useState(false); // Controle do formulário
  const [formData, setFormData] = useState({
    name: "",
    matricula: "",
    status: "ativo",
    setor: "",
    funcao: "",
    admissao: "",
  }); // Dados do formulário
  const [collaborators, setCollaborators] = useState([]); // Lista de colaboradores
  const [filteredCollaborators, setFilteredCollaborators] = useState([]); // Lista filtrada
  const navigate = useNavigate(); // Hook para redirecionamento

  // Função para abrir o formulário
  const openForm = () => {
    setIsFormOpen(true);
  };

  // Função para fechar o formulário
  const closeForm = () => {
    setIsFormOpen(false);
    clearForm(); // Limpa o formulário ao fechar
  };

  // Função para limpar o formulário
  const clearForm = () => {
    setFormData({
      name: "",
      matricula: "",
      status: "ativo",
      setor: "",
      funcao: "",
      admissao: "",
    });
  };

  // Função para lidar com alterações no formulário
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  // Função para salvar colaborador usando a API
  const saveCollaborator = async (e) => {
    e.preventDefault(); // Previne o comportamento padrão do formulário

    // Validação para garantir que todos os campos obrigatórios estejam preenchidos
    if (
      !formData.name ||
      !formData.matricula ||
      !formData.setor ||
      !formData.funcao ||
      !formData.admissao
    ) {
      alert("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    try {
      // Verifica se o usuário está autenticado
      if (!user?.id) {
        throw new Error("Usuário não autenticado.");
      }

      // Converte o campo `admissao` para uma data válida
      const admissaoDate = new Date(formData.admissao);
      if (isNaN(admissaoDate)) {
        throw new Error("Data de admissão inválida.");
      }

      // Prepara os dados para envio
      const employeeData = {
        name: formData.name,
        matricula: formData.matricula,
        status: formData.status,
        setor: formData.setor,
        funcao: formData.funcao,
        admissao: admissaoDate.toISOString(),
        unitId: selectedUnit?.id || null, // Incluir a unidade selecionada
      };

      // Salva usando a API
      const newEmployee = await createEmployee(employeeData);

      // Recarrega a lista completa da API para garantir sincronização
      await fetchCollaborators();

      // Fecha o formulário primeiro
      closeForm();

      // Mostra mensagem de sucesso
      alert("Colaborador adicionado com sucesso!");
    } catch (error) {
      console.error("Erro ao salvar colaborador:", error);
      alert(`Erro ao salvar colaborador: ${error}`);
    }
  };

  // Função para buscar colaboradores da API
  const fetchCollaborators = async () => {
    try {
      // Usar a unidade selecionada para filtrar colaboradores
      const unitId = selectedUnit?.id || null;
      const collaboratorsList = await getAllEmployees(unitId);

      // Convert date strings to Date objects for display
      const processedList = collaboratorsList.map(collaborator => ({
        ...collaborator,
        admissao: new Date(collaborator.admissao)
      }));

      setCollaborators(processedList);
      setFilteredCollaborators(processedList); // Inicializa com todos os colaboradores
    } catch (error) {
      console.error("Erro ao buscar colaboradores:", error);
    }
  };

  // Busca os colaboradores ao carregar o componente e quando a unidade mudar
  useEffect(() => {
    if (user?.id && selectedUnit) {
      fetchCollaborators();
    }
  }, [user, selectedUnit]);

  const handleSearch = (searchTerm) => {
    const lowerCaseTerm = searchTerm.toLowerCase();
    const filtered = collaborators.filter(
      (collaborator) =>
        collaborator.name.toLowerCase().includes(lowerCaseTerm) ||
        collaborator.matricula?.toLowerCase().includes(lowerCaseTerm)
    );
    setFilteredCollaborators(filtered);
  };

  // Função para lidar com o clique em um colaborador
  const handleCollaboratorClick = (id) => {
    navigate(`/employees-epi-history/${id}`); // Redireciona para a página com o ID do colaborador
  };

  // função para filtrar baseado no status
  const handleFilter = (status) => {
    const filtered = collaborators.filter(
      (collaborator) => collaborator.status === status
    );
    setFilteredCollaborators(filtered);
  };

  const handleClearFilters = () => {
    setFilteredCollaborators(collaborators); // Restaura todos os colaboradores
  };

  // Funções de download removidas - agora estão na página employees-epi-history


  return (
    <section>
      <section>
        <Header />
      </section>

      <section>
        <section className="max-w-[1366px] mx-auto bg-white mt-[120px] ">


          <Filters
            onFilter={handleFilter}
            onClearFilters={handleClearFilters}
          />


          {/* Ações */}
          <section className="flex items-center justify-between ">

            <div>
              <h1 className="font-semibold text-[#09090b] flex items-center">
                <span className="font-semibold text-[#09090b] mr-2">{collaborators.length}</span>
                Colaboradores
              </h1>
              {selectedUnit && (
                <p className="text-sm text-gray-600 mt-1">
                  {isMultiUnit ? `Unidade: ${selectedUnit.name}` : selectedUnit.name}
                  {selectedUnit.isMainUnit && (
                    <span className="ml-2 text-xs bg-green-100 text-green-800 px-1 rounded">
                      Matriz
                    </span>
                  )}
                </p>
              )}
            </div>

            <section className="flex items-center justify-between ">
              <SearchBar
                onSearch={handleSearch}
                placeholder="Pesquise um colaborador"
              />


              <button
                onClick={openForm}
                className="transition-colors shadow-sm text-base py-1 px-3 bg-transparent border-input border rounded-md  h-9 flex items-center md:text-sm hover:bg-[#FAFAFA]"
              >
                <span className="ml-2  font-semibold text-[#09090b]">Adicionar Colaborador</span>
              </button>
            </section>
          </section>

          {/* tabela colaboradores */}
          <section className="mt-6">
            <div className="rounded-md border">
            <table className="w-full">
              <thead>
                <tr className="border-b transition-colors hover:bg-muted/50">
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Colaborador
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Matrícula
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Status
                  </th>
                  {isMultiUnit && (
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Unidade
                    </th>
                  )}
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Setor
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Função
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Admissão
                  </th>
                  {/* Coluna de ações removida */}
                </tr>
              </thead>
              <tbody>
                {filteredCollaborators.map((colaborador) => (
                  <tr
                    key={colaborador.id}
                    onClick={() => handleCollaboratorClick(colaborador.id)} // Adiciona o evento de clique
                    className="border-b transition-colors hover:bg-muted/50 cursor-pointer"
                  >
                    <td className="p-4 align-middle font-medium">
                      {colaborador.name}
                    </td>
                    <td className="p-4 align-middle no-capitalize">
                      {colaborador.matricula}
                    </td>
                    <td className="p-4 align-middle">
                      {colaborador.status}
                    </td>
                    {isMultiUnit && (
                      <td className="p-4 align-middle">
                        <div className="flex items-center space-x-1">
                          <span>🏢</span>
                          <span>{colaborador.unit?.name || 'Sem unidade'}</span>
                          {colaborador.unit?.isMainUnit && (
                            <span className="text-xs bg-green-100 text-green-800 px-1 rounded">
                              Matriz
                            </span>
                          )}
                        </div>
                      </td>
                    )}
                    <td className="p-4 align-middle">
                      {colaborador.setor}
                    </td>
                    <td className="p-4 align-middle">
                      {colaborador.funcao}
                    </td>
                    <td className="p-4 align-middle no-capitalize">
                      {colaborador.admissao instanceof Date
                        ? colaborador.admissao.toLocaleDateString()
                        : new Date(colaborador.admissao).toLocaleDateString()}
                    </td>
                    {/* Coluna de ações removida */}

                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </section>
        </section>
      </section>

      {/* Formulário Modal */}
      <AddCollaboratorForm
        isOpen={isFormOpen}
        onClose={closeForm}
        onSave={saveCollaborator}
        formData={formData}
        setFormData={setFormData}
        clearForm={clearForm}
      />
    </section>
  );
};

export default Employees;
