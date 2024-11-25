import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { auth } from "../firebase-config"; // Importar a instância do Firebase Auth
import { collection, query, where, getDocs } from "firebase/firestore"; // Importar Firestore
import { db } from "../firebase-config";
import { useNavigate, Link } from "react-router-dom"; // Importar useNavigate e Link para navegação

const Header = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [hasPendingAlerts, setHasPendingAlerts] = useState(false); // Estado para pendências de EPIs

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

  // Função para verificar pendências de EPIs
  const checkPendingAlerts = async () => {
    try {
      const today = new Date();
      const sevenDaysLater = new Date(today);
      sevenDaysLater.setDate(today.getDate() + 7);

      const q = query(
        collection(db, "equipmentDeliveries"),
        where("nextReplacement", "<=", sevenDaysLater) // Filtra alertas com até 7 dias ou atrasados
      );

      const querySnapshot = await getDocs(q);
      setHasPendingAlerts(!querySnapshot.empty); // Define se há pendências
    } catch (error) {
      console.error("Erro ao verificar pendências de EPIs:", error);
    }
  };

  useEffect(() => {
    checkPendingAlerts();
  }, []);

  return (
    <header className="w-full fixed top-0 bg-white shadow z-10">
      <div className="max-w-[1366px] mx-auto flex items-center justify-between px-6 py-4">
        {/* Nome do sistema */}
        <h1
          className="text-2xl font-bold text-[#257738]"
          style={{ cursor: "pointer" }}
          onClick={handleLogoClick}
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
          <Link
            to="/alerts"
            className={`font-bold px-4 py-2 rounded hover:bg-gray-200 ${
              hasPendingAlerts
                ? "bg-red-500 text-white animate-pulse" // Animação CSS se houver pendências
                : "bg-gray-100 text-[#257738]"
            }`}
          >
            Pendências de EPIs
          </Link>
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
