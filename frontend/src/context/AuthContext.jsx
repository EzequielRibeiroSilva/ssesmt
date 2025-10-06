import { createContext, useContext, useEffect, useState } from "react";
import { getCurrentUser, logout } from "../services/auth.service";
import secureStorage from "../utils/secureStorage";

// Lista dos emails de Super Admin
const SUPER_ADMIN_EMAILS = [
  'eumandoadmin@ssesmt.com',
  'admincentral@ssesmt.com',
  'gestao.admin@ssesmt.com'
];

// Função utilitária para verificar se é Super Admin
const isSuperAdmin = (email) => {
  return SUPER_ADMIN_EMAILS.includes(email);
};

// Criação do contexto
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // const [lastActiveTime, setLastActiveTime] = useState(Date.now()); // Removido - não mais necessário

  useEffect(() => {
    // Check if user is already logged in
    try {
      const currentUser = getCurrentUser();
      if (currentUser) {
        // Adicionar flag de Super Admin ao usuário atual
        const userWithSuperAdminFlag = {
          ...currentUser,
          isSuperAdmin: isSuperAdmin(currentUser.email)
        };
        setUser(userWithSuperAdminFlag);
      }
    } catch (error) {
      // Log removido por segurança
    } finally {
      setLoading(false);
    }
  }, []);

  // 🚨 CORREÇÃO: Timeout de inatividade DESABILITADO temporariamente
  // O logout inesperado era causado por este timeout de 10 minutos no frontend
  // Agora o backend gerencia completamente a autenticação via JWT
  //
  // ANTES: Logout forçado após 10 minutos de inatividade no frontend
  // DEPOIS: Apenas o backend valida e gerencia tokens JWT
  //
  // useEffect(() => {
  //   const intervalId = setInterval(() => {
  //     if (Date.now() - lastActiveTime >= 10 * 60 * 1000) { // 10 minutos
  //       handleLogout(); // Deslogar o usuário
  //     }
  //   }, 1000); // Checar a cada segundo
  //
  //   return () => clearInterval(intervalId);
  // }, [lastActiveTime]);

  // 🚨 CORREÇÃO: Event listeners de inatividade DESABILITADOS
  // Não são mais necessários já que o timeout foi desabilitado
  //
  // const resetInactivityTimer = () => {
  //   setLastActiveTime(Date.now());
  // };
  //
  // useEffect(() => {
  //   const events = ["click", "mousemove", "keydown"];
  //   events.forEach((event) => {
  //     window.addEventListener(event, resetInactivityTimer);
  //   });
  //
  //   return () => {
  //     events.forEach((event) => {
  //       window.removeEventListener(event, resetInactivityTimer);
  //     });
  //   };
  // }, []);

  // Flag para evitar múltiplas chamadas de logout
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    // Evitar múltiplas chamadas simultâneas
    if (isLoggingOut) {
      // Log removido por segurança
      return;
    }

    // Log removido por segurança
    setIsLoggingOut(true);

    try {
      // Limpar estado do usuário IMEDIATAMENTE
      setUser(null);
      localStorage.removeItem('selectedUnit');

      // Tentar fazer logout no servidor (sem bloquear a interface)
      await logout();

    } catch (error) {
      // Log removido por segurança
      // Garantir que o estado seja limpo mesmo em caso de erro
      setUser(null);
      localStorage.removeItem('selectedUnit');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const login = (userData) => {
    // Adicionar flag de Super Admin ao userData
    const userWithSuperAdminFlag = {
      ...userData,
      isSuperAdmin: isSuperAdmin(userData.email)
    };
    setUser(userWithSuperAdminFlag);
    // setLastActiveTime(Date.now()); // Removido - não mais necessário
  };

  const updateUserData = (userData) => {
    // Adicionar flag de Super Admin ao userData
    const userWithSuperAdminFlag = {
      ...userData,
      isSuperAdmin: isSuperAdmin(userData.email)
    };

    setUser(userWithSuperAdminFlag);
    // Usar secureStorage para persistir corretamente
    secureStorage.setUser(userWithSuperAdminFlag);
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      login,
      logout: handleLogout,
      updateUserData,
      isSuperAdmin: user ? isSuperAdmin(user.email) : false
    }}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook personalizado para usar o contexto
export const useAuth = () => useContext(AuthContext);
