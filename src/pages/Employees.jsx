import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom"; // Importar useNavigate para redirecionamento
import { db } from "../firebase-config";
import { collection, addDoc, getDocs, query, where } from "firebase/firestore"; // Incluímos o método 'query' e 'where'
import { useAuth } from "../context/AuthContext";
import Header from "../components/Header";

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
          admissao: admissaoDate,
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
            
            <button
              onClick={openForm}
              className="button_slide slide_down flex items-center mt-4 mr-2 px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out"
            >
              Adicionar Colaborador
            </button>
          </section>

          {/* tabela colaboradores */}
          <div className="max-w-[1366px] mx-2 mt-[20px] md:mt-[20px]">
            <table className="min-w-full divide-y-[1px] divide-gray-200 bg-white text-sm overflow-x-auto rounded-lg border-2 border-gray-500">
              <thead className="ltr:text-left rtl:text-right border-2 border-gray-600">
                <tr>
                  <th className="text-left whitespace-nowrap py-4 pl-2 font-medium text-gray-900">
                    Colaborador
                  </th>
                  <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-medium text-gray-900">
                    Matrícula
                  </th>
                  <th className="text-left whitespace-nowrap py-4 font-medium text-gray-900">
                    Status
                  </th>
                  <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-medium text-gray-900">
                    Setor
                  </th>
                  <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-medium text-gray-900">
                    Função
                  </th>
                  <th className="text-left whitespace-nowrap py-4 hidden md:table-cell font-medium text-gray-900">
                    Admissão
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 ">
                {collaborators.map((colaborador) => (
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
                      {new Date(colaborador.admissao.seconds * 1000).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </section>

      {/* Formulário Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-gray-700 bg-opacity-75 flex items-center justify-center z-50">
          <div className="bg-white p-8 w-[400px]">
            <h2 className="text-1xl font-bold mb-4 text-[#257738]">
              Adicionar Colaborador
            </h2>
            <form onSubmit={saveCollaborator}>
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
                  onClick={closeForm}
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
      )}
    </section>
  );
};

export default Employees;
