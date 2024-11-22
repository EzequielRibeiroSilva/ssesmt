import { useAuth } from "../context/AuthContext";
import { auth } from "../firebase-config"; // Importar a instância do Firebase Auth
import { useNavigate } from "react-router-dom"; // Importar useNavigate para redirecionamento

const Header = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await auth.signOut(); // Aguarda a execução do logout
      window.location.href = "/"; // Redireciona para a página de login
    } catch (error) {
      console.error("Erro ao realizar logout:", error);
    }
  };

  const handleLogoClick = () => {
    if (user?.type === "common") {
      navigate("/employees"); // Redireciona para a página Employees
    }
  };

  return (
    
    <header className="w-full fixed top-0 bg-white shadow z-10">
      <div className="max-w-[1366px] mx-auto flex items-center justify-between px-6 py-4">
        {/* Nome do sistema */}
        <h1
          className="text-2xl font-bold text-[#257738]"
          style={{ cursor: "pointer" }}
          onClick={handleLogoClick} // Adiciona o evento de clique
        >
          SSESMT
        </h1>

        {/* Conteúdo do header */}
        <div className="flex items-center space-x-4">
          {user?.type === "common" && (
            <span className="text-lg font-medium text-gray-700">
              {user.companyName || "Nome da Empresa"}
            </span>
          )}
          <button
            onClick={handleLogout}
            className="text-[#257738] font-bold px-4 py-2 bg-gray-100 rounded hover:bg-gray-200"
          >
            Sair
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
