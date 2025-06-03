import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom"; // Importar useNavigate para redirecionamento
import { useAuth } from "../context/AuthContext";
import { getAllEmployees, createEmployee } from "../services/employee.service";
import enhancedSignatureService from "../services/enhancedSignatureService";

// components
import Header from "../components/Header";
import AddCollaboratorForm from "../components/AddCollaboratorForm"; // Import do novo componente
import SearchBar from "../components/SearchBar";
import Filters from "../components/Filters";

// icons
import { FileText, Download, FolderOpen } from "lucide-react";

const Employees = () => {
  const { user } = useAuth(); // Recupera o usuário autenticado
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
      const collaboratorsList = await getAllEmployees();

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

  // Busca os colaboradores ao carregar o componente
  useEffect(() => {
    if (user?.id) {
      fetchCollaborators();
    }
  }, [user]);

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

  // Função para fazer download do relatório de assinaturas do funcionário
  const handleDownloadEmployeeReport = async (employeeId, employeeName) => {
    try {
      console.log(`📊 Iniciando download do relatório para: ${employeeName}`);
      await enhancedSignatureService.downloadEmployeeReport(employeeId);
    } catch (error) {
      console.error('❌ Erro ao fazer download do relatório:', error);
      alert('Erro ao fazer download do relatório. Tente novamente.');
    }
  };

  // Função para fazer download da ficha de EPI do funcionário
  const handleDownloadEPIForm = async (employeeId, employeeName) => {
    try {
      console.log(`📋 Iniciando download da ficha de EPI para: ${employeeName}`);
      await enhancedSignatureService.downloadEmployeeEPIForm(employeeId);
    } catch (error) {
      console.error('❌ Erro ao fazer download da ficha de EPI:', error);
      alert('Erro ao fazer download da ficha de EPI. Tente novamente.');
    }
  };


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

            <h1 className="font-semibold text-[#09090b] flex items-center">
              
              <span className="font-semibold text-[#09090b] mr-2">{collaborators.length}</span>
              Colaboradores
            </h1>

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
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Setor
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Função
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Admissão
                  </th>
                  <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                    Ações
                  </th>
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
                    <td className="p-4 align-middle">
                      <div className="flex gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation(); // Evita que o clique na linha seja acionado
                            handleDownloadEmployeeReport(colaborador.id, colaborador.name);
                          }}
                          className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-8 w-8"
                          title="Download relatório de assinaturas"
                        >
                          <FileText className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation(); // Evita que o clique na linha seja acionado
                            handleDownloadEPIForm(colaborador.id, colaborador.name);
                          }}
                          className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground h-8 w-8"
                          title="Download ficha de EPI"
                        >
                          <FolderOpen className="h-4 w-4" />
                        </button>
                      </div>
                    </td>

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
