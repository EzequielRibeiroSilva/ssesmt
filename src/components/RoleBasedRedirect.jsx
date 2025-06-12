import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

/**
 * Componente para redirecionamento baseado no tipo de usuário
 * Auxiliares são redirecionados para /employees após login
 * Outros usuários seguem o fluxo normal
 */
const RoleBasedRedirect = ({ children }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (user && user.type === 'auxiliar') {
      // Se é auxiliar e não está na página de funcionários ou histórico de EPI
      const allowedPaths = ['/employees', '/employees-epi-history'];
      const isOnAllowedPath = allowedPaths.some(path => 
        location.pathname.startsWith(path)
      );

      if (!isOnAllowedPath) {
        // Redirecionar auxiliar para página de funcionários
        navigate('/employees', { replace: true });
      }
    }
  }, [user, location.pathname, navigate]);

  return children;
};

export default RoleBasedRedirect;
