import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Login from "./pages/Login"; // Página de login
import Employees from "./pages/Employees"; // Exemplo de página onde o Header será usado
import MasterDashboard from "./pages/MasterDashboard"; // Outra página que utiliza o Header
import EmployeesEpiHistory from "./pages/EmployeesEpiHistory"; // Outra página que utiliza o Header
import Alerts from "./pages/Alerts"; // Import da nova página

const App = () => {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/master-dashboard" element={<MasterDashboard />} />
          <Route path="/employees-epi-history/:id" element={<EmployeesEpiHistory />} />
          <Route path="/alerts" element={<Alerts />} /> {/* Nova rota para Alertas */}
          {/* Adicione outras rotas aqui */}
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;
