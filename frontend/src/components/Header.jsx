import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { useUnit } from "../context/UnitContext";
import { useNavigate, Link } from "react-router-dom";
import { getPendingAlerts } from "../services/alert.service";
import UnitSelector from "./UnitSelector";
import { formatCNPJ } from "../utils/formatters";
import "../styles/animations.css";

const Header = () => {
  const { user, logout } = useAuth();
  const { selectedUnit } = useUnit();
  const navigate = useNavigate();
  const [hasPendingAlerts, setHasPendingAlerts] = useState(false); // Estado para pendências de EPIs
  const [cnpj, setCnpj] = useState(""); // Estado para armazenar o CNPJ

  const handleLogout = async () => {
    try {
      await logout(); // Realiza o logout usando o auth service
      navigate("/", { replace: true }); // Redireciona para login e limpa o histórico
    } catch (error) {
      // Log removido por segurança
}
  };
  

  const handleLogoClick = () => {
    if (user?.type === "common") {
      navigate("/employees"); // Redireciona para a página Employees
    }
  };


  // Função para verificar pendências de EPIs (próximos do vencimento)
const checkPendingAlerts = useCallback(async () => {
  try {
    if (!user) {
      // Log removido por segurança
setHasPendingAlerts(false);
      return;
    }

    // Log removido por segurança
// Buscar alertas pendentes usando o serviço com filtro de unidade
    const unitId = selectedUnit?.id || null;
    const alerts = await getPendingAlerts(unitId);
    // Log removido por segurança
if (!alerts || alerts.length === 0) {
      setHasPendingAlerts(false);
      // Log removido por segurança
return;
    }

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
    const hasPending = urgentAlerts.length > 0;
    setHasPendingAlerts(hasPending);

    // Log removido por segurança
// Log removido por segurança
} catch (error) {
    // Log removido por segurança
// Log removido por segurança
// Se for erro 401, não fazer logout automático aqui
    if (error.response?.status === 401) {
      // Log removido por segurança - não expor informações sobre tokens
    }

    setHasPendingAlerts(false);
  }
}, [user, selectedUnit]);


  // Função para buscar o CNPJ do usuário logado
  const fetchCnpj = useCallback(async () => {
    try {
      if (user?.company) {
        // CNPJ should be available in user data from the backend
        setCnpj(formatCNPJ(user.company.cnpj) || "CNPJ não disponível");
      }
    } catch (error) {
      // Log removido por segurança
}
  }, [user]);

  useEffect(() => {
    if (user && selectedUnit) {
      checkPendingAlerts();
      fetchCnpj();

      // Verificar pendências a cada 5 minutos
      const interval = setInterval(() => {
        checkPendingAlerts();
      }, 5 * 60 * 1000); // 5 minutos

      // Cleanup do interval quando o componente for desmontado
      return () => clearInterval(interval);
    }
  }, [user, selectedUnit, checkPendingAlerts, fetchCnpj]);

  return (
    <header className="w-full fixed top-0 bg-white shadow z-10">
      <div className="max-w-[1366px] mx-auto flex items-center justify-between px-10 py-4">
        {/* Nome do sistema */}
        <h1
          className="text-2xl font-bold text-primary cursor-pointer"
          onClick={handleLogoClick}
        >
          SSESMT
        </h1>

        {/* Conteúdo do header */}
        <div className="flex items-center space-x-4">
  {user?.type === "common" && (
    <div className="flex items-center space-x-4">
      <span className="text-foreground">
        <span>{user.company?.name || "Nome da Empresa"}</span>
        <span className="ml-3">{cnpj}</span>
      </span>
      <UnitSelector />
    </div>
  )}
  <Link
  to="/alerts"
  className={`inline-flex items-center justify-center h-9 px-4 py-2 rounded-md transition-all duration-300 shadow-sm border ${
    hasPendingAlerts
      ? "bg-primary text-primary-foreground blink-animation pending-button hover:bg-secondary hover:text-primary"
      : "bg-primary text-primary-foreground hover:bg-primary/90"
  }`}
  title={hasPendingAlerts ? "Há EPIs próximos do vencimento (≤7 dias)" : "Verificar pendências de EPIs"}
>
  Pendências
</Link>

<Link
  to="/equipment"
  className="inline-flex items-center justify-center h-9 px-4 py-2 rounded-md transition-colors shadow-sm border bg-background border-input hover:bg-accent hover:text-accent-foreground text-foreground"
  title="Gerenciar EPIs cadastrados"
>
  EPIs
</Link>

<Link
  to="/advanced-signatures"
  className="inline-flex items-center justify-center h-9 px-4 py-2 rounded-md transition-colors shadow-sm border bg-blue-600 border-blue-600 hover:bg-blue-700 text-white"
  style={{
    borderWidth: "1px",
  }}
  title="Assinaturas Digitais Avançadas"
>
  🔒 Assinaturas
</Link>

{user?.type === 'common' && (
  <Link
    to="/my-units"
    className="inline-flex items-center justify-center h-9 px-4 py-2 rounded-md transition-colors shadow-sm border bg-purple-600 border-purple-600 hover:bg-purple-700 text-white"
    style={{
      borderWidth: "1px",
    }}
    title="Gerenciar minhas unidades/filiais"
  >
    🏢 Minhas Unidades
  </Link>
)}

  <button
    onClick={handleLogout}
    className="transition-colors shadow-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-accent hover:text-accent-foreground text-foreground"
  >
    Sair
  </button>
</div>

      </div>
    </header>
  );
};

export default Header;