import { BrowserRouter as Router, Route, Routes, Navigate } from "react-router-dom"; // Adicione Navigate
import { AuthProvider } from "./context/AuthContext";
import PrivateRoute from "./components/PrivateRoute";
import Login from "./pages/Login";
import Employees from "./pages/Employees";
import MasterDashboard from "./pages/MasterDashboard";
import EmployeesEpiHistory from "./pages/EmployeesEpiHistory";
import Alerts from "./pages/Alerts";
import Equipment from "./pages/Equipment";
import AdvancedSignatures from "./pages/AdvancedSignatures";

const App = () => {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Rota pública */}
          <Route path="/" element={<Login />} />

          {/* Rotas protegidas */}
          <Route element={<PrivateRoute />}>
            <Route path="/employees" element={<Employees />} />
            <Route path="/master-dashboard" element={<MasterDashboard />} />
            <Route path="/employees-epi-history/:id" element={<EmployeesEpiHistory />} />
            <Route path="/alerts" element={<Alerts />} />
            <Route path="/equipment" element={<Equipment />} />
            <Route path="/advanced-signatures" element={<AdvancedSignatures />} />
          </Route>

          {/* Rota fallback */}
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;
