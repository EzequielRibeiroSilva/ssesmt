import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { getAllAlerts } from "../services/alert.service";
import "../styles/animations.css";

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [hasPendingAlerts, setHasPendingAlerts] = useState(false); // Estado para pendências de EPIs
  const [cnpj, setCnpj] = useState(""); // Estado para armazenar o CNPJ

  const handleLogout = async () => {
    try {
      await logout(); // Realiza o logout usando o auth service
      navigate("/", { replace: true }); // Redireciona para login e limpa o histórico
    } catch (error) {
      console.error("Erro ao realizar logout:", error);
    }
  };
  

  const handleLogoClick = () => {
    if (user?.type === "common") {
      navigate("/employees"); // Redireciona para a página Employees
    }
  };


  // Função para verificar pendências de EPIs (próximos do vencimento)
const checkPendingAlerts = async () => {
  try {
    if (!user) {
      console.warn("Usuário não encontrado ou não logado.");
      setHasPendingAlerts(false);
      return;
    }

    // Buscar alertas pendentes usando o serviço
    const alerts = await getAllAlerts();

    // Data atual
    const today = new Date();

    // Filtrar alertas que estão próximos do vencimento (7 dias ou menos)
    const urgentAlerts = alerts.filter(alert => {
      if ((alert.status !== 'pendente' && alert.status !== 'pending') || !alert.dueDate) {
        return false;
      }

      const dueDate = new Date(alert.dueDate);
      const diffTime = dueDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      // Considera urgente se vence em 7 dias ou menos (incluindo vencidos)
      return diffDays <= 7;
    });

    // Define o estado com base no resultado da consulta
    setHasPendingAlerts(urgentAlerts.length > 0);

    console.log(`Verificação de pendências: ${urgentAlerts.length} EPIs próximos do vencimento (≤7 dias)`);
  } catch (error) {
    console.error("Erro ao verificar pendências de EPIs:", error);
    setHasPendingAlerts(false);
  }
};


  // Função para buscar o CNPJ do usuário logado
  const fetchCnpj = async () => {
    try {
      if (user?.company) {
        // CNPJ should be available in user data from the backend
        setCnpj(user.company.cnpj || "CNPJ não disponível");
      }
    } catch (error) {
      console.error("Erro ao buscar CNPJ:", error);
    }
  };

  useEffect(() => {
    if (user) {
      checkPendingAlerts();
      fetchCnpj();

      // Verificar pendências a cada 5 minutos
      const interval = setInterval(() => {
        checkPendingAlerts();
      }, 5 * 60 * 1000); // 5 minutos

      // Cleanup do interval quando o componente for desmontado
      return () => clearInterval(interval);
    }
  }, [user]);

  return (
    <header className="w-full fixed top-0 bg-white shadow z-10">
      <div className="max-w-[1366px] mx-auto flex items-center justify-between px-10 py-4">
        {/* Nome do sistema */}
        <h1
          className="text-2xl font-bold text-green-800"
          style={{ cursor: "pointer" }}
          onClick={handleLogoClick}
        >
          SSESMT
        </h1>

        {/* Conteúdo do header */}
        <div className="flex items-center space-x-4">
  {user?.type === "common" && (
    <span className="ml-2 text-[#09090b]">
      <span>{user.company?.name || "Nome da Empresa"}</span>
      <span className="ml-3"> {cnpj}</span>
    </span>
  )}
  <Link
  to="/alerts"
  className={`inline-flex items-center justify-center h-9 px-4 py-2 rounded-md transition-all duration-300 shadow-sm border ${
    hasPendingAlerts
      ? "bg-green-800 text-white border-green-800 blink-animation pending-button hover:bg-green-100 hover:text-green-800" // Estilo urgente com animação usando cores do tema
      : "bg-green-800 text-white border-green-800 hover:bg-green-700" // Estilo normal com cor do tema
  }`}
  style={{
    borderWidth: "1px",
  }}
  title={hasPendingAlerts ? "Há EPIs próximos do vencimento (≤7 dias)" : "Verificar pendências de EPIs"}
>
  Pendências
</Link>

<Link
  to="/equipment"
  className="inline-flex items-center justify-center h-9 px-4 py-2 rounded-md transition-colors shadow-sm border bg-background border-input hover:bg-[#FAFAFA] text-[#09090b]"
  style={{
    borderWidth: "1px",
  }}
  title="Gerenciar EPIs cadastrados"
>
  EPIs
</Link>

  <button
    onClick={handleLogout}
    className="transition-colors shadow-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#FAFAFA]"

  >
    <span className="text-[#09090b]">Sair</span>
  </button>
</div>

      </div>
    </header>
  );
};

export default Header;