import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom"; // Importar useNavigate para redirecionamento
import { db } from "../firebase-config";
import { collection, addDoc, getDocs, query, where } from "firebase/firestore"; // Incluímos o método 'query' e 'where'
import { useAuth } from "../context/AuthContext";

// components 
import Header from "../components/Header";
import AddCollaboratorForm from "../components/AddCollaboratorForm"; // Import do novo componente
import SearchBar from "../components/SearchBar";

const Employees = () => {
  const { user } = useAuth(); // Recupera o usuário autenticado
  const [isFormOpen, setIsFormOpen] = useState(false); // Controle do formulário
  const [formData, setFormData] = useState({
    name: "",
    matricula: "",
    status: "Ativo",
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
      status: "Ativo",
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

  // Função para salvar colaborador no Firestore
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
      // Verifica se o `user.uid` está disponível
      if (!user?.uid) {
        throw new Error("Usuário não autenticado. Não foi possível obter o UID.");
      }

      // Converte o campo `admissao` para uma data válida
      const admissaoDate = new Date(formData.admissao);
      if (isNaN(admissaoDate)) {
        throw new Error("Data de admissão inválida.");
      }

      // Salva no Firestore
      const docRef = await addDoc(collection(db, "collaborators"), {
        userId: user.uid, // Relaciona o colaborador ao usuário autenticado
        name: formData.name,
        matricula: formData.matricula,
        status: formData.status,
        setor: formData.setor,
        funcao: formData.funcao,
        admissao: admissaoDate,
      });

      // Atualiza localmente a lista de colaboradores
      setCollaborators((prev) => [
        ...prev,
        {
          id: docRef.id,
          userId: user.uid,
          ...formData,
          admissao: admissaoDate, // Converta para objeto Date
        },
      ]);

      closeForm(); // Fecha o formulário
    } catch (error) {
      console.error("Erro ao salvar colaborador:", error.message);
      alert(`Erro ao salvar colaborador: ${error.message}`);
    }
  };

  // Função para buscar colaboradores do Firestore
  const fetchCollaborators = async () => {
    try {
      const q = query(
        collection(db, "collaborators"),
        where("userId", "==", user.uid) // Filtra os colaboradores pelo 'userId'
      );
      const querySnapshot = await getDocs(q);

      const collaboratorsList = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setCollaborators(collaboratorsList);
      setFilteredCollaborators(collaboratorsList); // Inicializa com todos os colaboradores
    } catch (error) {
      console.error("Erro ao buscar colaboradores:", error.message);
    }
  };

  // Busca os colaboradores ao carregar o componente
  useEffect(() => {
    if (user?.uid) {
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

  return (
    <section>
      <section>
        <Header />
      </section>

      <section>
        <section className="max-w-[1366px] mx-auto bg-white mt-[100px]">
          {/* Filtros */}
          <section className="max-w-[1366px] flex items-center mt-10 m-2">
            <button className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out">
              Ativos
            </button>
            <button className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out">
              Afastados
            </button>
            <button className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out">
              Desligados
            </button>
          </section>

          {/* Ações */}
          <section className="flex items-center justify-between">

            <h1 className="text-[#257738] mt-6 ml-2 mb-2 sm:mb-0 font-bold">
              Colaboradores
            </h1>

            <section className="flex items-center justify-between">
            <SearchBar
              onSearch={handleSearch}
              placeholder="Pesquise um colaborador"
            />
            
            <button
              onClick={openForm}
              className="button_slide slide_down flex items-center  mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
            >
              Adicionar Colaborador
            </button>
            </section>
          </section>

          {/* tabela colaboradores */}
          <div className="max-w-[1366px] mx-2 mt-[20px] md:mt-[20px]">
            <table className="min-w-full divide-y-[1px] divide-gray-200 bg-white text-sm overflow-x-auto rounded-lg border-2 border-gray-500">
              <thead className="ltr:text-left rtl:text-right border-2 border-gray-600">
                <tr>
                  <th className="text-left whitespace-nowrap py-4 pl-2 font-bold text-[#257738]">
                    Colaborador
                  </th>
                  <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-bold text-[#257738]">
                    Matrícula
                  </th>
                  <th className="text-left whitespace-nowrap py-4 font-bold text-[#257738]">
                    Status
                  </th>
                  <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-bold text-[#257738]">
                    Setor
                  </th>
                  <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-bold text-[#257738]">
                    Função
                  </th>
                  <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-bold text-[#257738]">
                    Admissão
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 ">
              {filteredCollaborators.map((colaborador) => (
                  <tr
                    key={colaborador.id}
                    onClick={() => handleCollaboratorClick(colaborador.id)} // Adiciona o evento de clique
                    className="cursor-pointer hover:bg-gray-100 border-2 border-gray-600"
                  >
                    <td className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900 border-l-2 border-b-2 border-gray-600">
                      {colaborador.name}
                    </td>
                    <td className="text-left whitespace-nowrap py-4 hidden md:table-cell font-medium text-gray-900 border-b-2 border-gray-600">
                      {colaborador.matricula}
                    </td>
                    <td className="text-left whitespace-nowrap py-4 font-medium text-gray-900 border-b-2 border-gray-600">
                      {colaborador.status}
                    </td>
                    <td className="text-left whitespace-nowrap py-4 hidden md:table-cell font-medium text-gray-900 border-b-2 border-gray-600">
                      {colaborador.setor}
                    </td>
                    <td className="text-left whitespace-nowrap py-4 hidden md:table-cell font-medium text-gray-900 border-b-2 border-gray-600">
                      {colaborador.funcao}
                    </td>
                    <td className="text-left whitespace-nowrap py-4 hidden md:table-cell font-medium text-gray-900 border-r-2 border-b-2 border-gray-600">
                      {colaborador.admissao instanceof Date
                        ? colaborador.admissao.toLocaleDateString()
                        : new Date(colaborador.admissao.seconds * 1000).toLocaleDateString()}
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
