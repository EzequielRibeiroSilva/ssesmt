import { createContext, useContext, useEffect, useState } from "react";
import { getCurrentUser, logout } from "../services/auth.service";

// Criação do contexto
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastActiveTime, setLastActiveTime] = useState(Date.now());

  useEffect(() => {
    // Check if user is already logged in
    try {
      const currentUser = getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
      }
    } catch (error) {
      console.error("Error getting current user:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Monitorar a inatividade do usuário e deslogar após 10 minutos
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (Date.now() - lastActiveTime >= 10 * 60 * 1000) { // 10 minutos
        handleLogout(); // Deslogar o usuário
      }
    }, 1000); // Checar a cada segundo

    return () => clearInterval(intervalId);
  }, [lastActiveTime]);

  // Resetar o tempo de inatividade a cada interação do usuário
  const resetInactivityTimer = () => {
    setLastActiveTime(Date.now());
  };

  // Configurar os eventos de interação do usuário (como clicks e teclas pressionadas)
  useEffect(() => {
    const events = ["click", "mousemove", "keydown"];
    events.forEach((event) => {
      window.addEventListener(event, resetInactivityTimer);
    });

    return () => {
      events.forEach((event) => {
        window.removeEventListener(event, resetInactivityTimer);
      });
    };
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      setUser(null);
      // Limpar dados específicos do usuário do localStorage
      localStorage.removeItem('selectedUnit');
    } catch (error) {
      console.error("Logout error:", error);
      setUser(null);
      // Limpar dados específicos do usuário do localStorage mesmo em caso de erro
      localStorage.removeItem('selectedUnit');
    }
  };

  const login = (userData) => {
    setUser(userData);
    setLastActiveTime(Date.now());
  };

  const updateUserData = (userData) => {
    setUser(userData);
    // Atualizar também no localStorage para persistir
    localStorage.setItem('user', JSON.stringify(userData));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout: handleLogout, updateUserData }}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook personalizado para usar o contexto
export const useAuth = () => useContext(AuthContext);
