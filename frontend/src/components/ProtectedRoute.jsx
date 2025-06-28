// src/components/ProtectedRoute.jsx
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AccessDenied from "../pages/AccessDenied";

const ProtectedRoute = ({ children, allowedTypes, showAccessDenied = false }) => {
  const { user, loading } = useAuth();

  if (loading) return <p>Carregando...</p>;

  if (!user) return <Navigate to="/login" replace />;

  if (allowedTypes && !allowedTypes.includes(user.type)) {
    // Mostrar página de acesso negado ou redirecionar
    if (showAccessDenied) {
      return <AccessDenied />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
