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
  const [cnpj, setCnpj] = useState(""); // Estado para armazenar o CNPJ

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
    if (!user) {
      console.warn("Usuário não encontrado ou não logado.");
      setHasPendingAlerts(false);
      return;
    }

    const today = new Date();
    const sevenDaysLater = new Date(today);
    sevenDaysLater.setDate(today.getDate() + 7);

    // Passo 1: Obter os IDs dos colaboradores associados ao usuário logado
    const collaboratorsQuery = query(
      collection(db, "collaborators"),
      where("userId", "==", user.uid) // Filtra colaboradores do técnico logado
    );
    const collaboratorsSnapshot = await getDocs(collaboratorsQuery);

    if (collaboratorsSnapshot.empty) {
      console.warn("Nenhum colaborador encontrado para o usuário logado.");
      setHasPendingAlerts(false); // Zera o estado de alertas
      return;
    }

    const employeeIds = collaboratorsSnapshot.docs.map((doc) => doc.id);

    // Passo 2: Verificar pendências de EPIs para os colaboradores encontrados
    const deliveriesQuery = query(
      collection(db, "equipmentDeliveries"),
      where("employeeId", "in", employeeIds), // Filtra pelos IDs dos colaboradores associados
      where("status", "==", "pendente"),
      where("nextReplacement", "<=", sevenDaysLater) // Inclui pendências próximas ou atrasadas
    );

    const deliveriesSnapshot = await getDocs(deliveriesQuery);

    // Define o estado com base no resultado da consulta
    setHasPendingAlerts(!deliveriesSnapshot.empty);
  } catch (error) {
    console.error("Erro ao verificar pendências de EPIs:", error);
    setHasPendingAlerts(false);
  }
};


  useEffect(() => {
    checkPendingAlerts();
  }, []);

  // Função para buscar o CNPJ do usuário logado
  const fetchCnpj = async () => {
    try {
      if (user?.uid) {
        const q = query(
          collection(db, "users"),
          where("email", "==", user.email)
        );
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const userData = querySnapshot.docs[0].data();
          setCnpj(userData.cnpj || "CNPJ não disponível");
        }
      }
    } catch (error) {
      console.error("Erro ao buscar CNPJ:", error);
    }
  };

  useEffect(() => {
    checkPendingAlerts();
    fetchCnpj();
  }, [user]);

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
      <span>{user.companyName || "Nome da Empresa"}</span>
      <span className="ml-3"> {cnpj}</span>
    </span>
  )}
  <Link
  to="/alerts"
  className={`button_slide_epi slide_down_epi flex items-center px-4 py-3 text-sm font-bold tracking-wide cursor-pointer shadow-inner transition-all duration-400 ease-out ${
    hasPendingAlerts
      ? "animate-pulse text-white" // Animação e texto branco para pendências
      : "text-[#257738]" // Cor verde para estado normal
  }`}
  style={{
    backgroundColor: hasPendingAlerts ? "#257738" : "#257738", // Fundo vermelho para pendências ou cinza claro para normal
    border: `2px solid ${hasPendingAlerts ? "#257738" : "#257738"}`, // Borda correspondente ao estado
  }}
>
  PENDÊNCIAS
</Link>

  <button
    onClick={handleLogout}
    className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer"

  >
    Sair
  </button>
</div>

      </div>
    </header>
  );
};

export default Header;