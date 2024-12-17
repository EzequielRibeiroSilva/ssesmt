import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "../firebase-config";
import { doc, getDoc } from "firebase/firestore";

// Criação do contexto
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastActiveTime, setLastActiveTime] = useState(Date.now());

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", currentUser.uid));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            setUser({
              ...currentUser,
              type: userData.type,
              companyName: userData.empresa || "Nome não disponível",
            });
          } else {
            console.warn("Documento do usuário não encontrado.");
            setUser(currentUser);
          }
        } catch (error) {
          console.error("Erro ao buscar informações do usuário:", error);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Monitorar a inatividade do usuário e deslogar após 5 minutos
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (Date.now() - lastActiveTime >= 10 * 60 * 1000) { // 10 minutos
        signOut(auth); // Deslogar o usuário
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

  return (
    <AuthContext.Provider value={{ user, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

// Hook personalizado para usar o contexto
export const useAuth = () => useContext(AuthContext);
