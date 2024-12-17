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
      await auth.signOut(); // Realiza o logout no Firebase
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
      <div className="max-w-[1366px] mx-auto flex items-center justify-between px-10 py-4">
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
    <span className="ml-2  font-semibold text-[#09090b]"> 
      <span>{user.companyName || "Nome da Empresa"}</span>
      <span className="ml-3"> {cnpj}</span>
    </span>
  )}
  <Link
  to="/alerts"
  className={`inline-flex items-center justify-center h-9 px-4 py-2 text-sm  rounded-md transition-colors shadow-sm bg-[#257738] text-white ${
    hasPendingAlerts
      ? "animate-pulse bg-[#257738] text-white border-[#257738] font-semibold" // Estilo para pendências
      : "bg-[#257738]  text-white border-[#257738] font-semibold" // Estilo normal
  }`}
  style={{
    borderWidth: "1px",
  }}
>
  Pendências
</Link>


  <button
    onClick={handleLogout}
    className="transition-colors shadow-sm font-medium text-sm py-2 px-4 bg-background border-input border rounded-md truncate whitespace-nowrap gap-2 justify-center items-center h-9 inline-flex cursor-pointer hover:bg-[#FAFAFA]"

  >
    <span className="font-semibold text-[#09090b]">Sair</span>
  </button>
</div>

      </div>
    </header>
  );
};

export default Header;