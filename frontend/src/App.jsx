import { BrowserRouter as Router, Route, Routes, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { UnitProvider } from "./context/UnitContext";
import PrivateRoute from "./components/PrivateRoute";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/layout/AppLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Employees from "./pages/Employees";
import MasterDashboard from "./pages/MasterDashboard";
import UnitsManagement from "./pages/UnitsManagement";
import MyUnits from "./pages/MyUnits";
import EmployeesEpiHistory from "./pages/EmployeesEpiHistory";
import EmployeesAso from "./pages/EmployeesAso";
import ProgramasSst from "./pages/ProgramasSst";
import Alerts from "./pages/Alerts";
import Equipment from "./pages/Equipment";

import UserSettings from "./pages/UserSettings";
import BackupManagement from "./pages/BackupManagement";
import AuditPage from "./pages/AuditPage";
import SectorsAndFunctions from "./pages/SectorsAndFunctions";
import SimpleFunctionTest from "./pages/SimpleFunctionTest";
import Trainings from "./pages/Trainings";
import TrainingDeliveries from "./pages/TrainingDeliveries";
import ConfirmationPage from "./pages/ConfirmationPage";
import DigitalConfirmations from "./pages/DigitalConfirmations";
import NotificationDashboard from "./pages/NotificationDashboard";
import AnalyticsDashboard from "./pages/AnalyticsDashboard";
import AnalyticsSectors from "./pages/analytics/AnalyticsSectors";
import AnalyticsConfirmations from "./pages/analytics/AnalyticsConfirmations";
import AnalyticsEmployees from "./pages/analytics/AnalyticsEmployees";
import AnalyticsTrends from "./pages/analytics/AnalyticsTrends";
import AnalyticsReports from "./pages/analytics/AnalyticsReports";
import AnalyticsAdvanced from "./pages/analytics/AnalyticsAdvanced";
import WhatsAppSettings from "./pages/WhatsAppSettings";
import ManageAuxiliares from "./pages/ManageAuxiliares";
import { Toaster } from "sonner";
import frontendMonitoring from "./services/monitoring.service";
import EnvironmentDebug from "./components/EnvironmentDebug";

// Componente de teste do Sentry (apenas para Super Admins)
const SentryTest = () => {
  const { user, isSuperAdmin } = useAuth();

  // Só permitir acesso para Super Admins
  if (!user || !isSuperAdmin) {
    return (
      <div style={{ padding: '20px', textAlign: 'center' }}>
        <h2>🔒 Acesso Restrito</h2>
        <p>Esta ferramenta está disponível apenas para administradores do sistema.</p>
      </div>
    );
  }

  const testError = () => {
    throw new Error('🧪 Teste do Sentry - Frontend funcionando!');
  };

  const testCapture = () => {
    frontendMonitoring.captureEvent('Teste manual do Sentry', 'info', {
      tags: { source: 'manual-test' },
      extra: { timestamp: new Date().toISOString() }
    });
    alert('Evento enviado para o Sentry!');
  };

  return (
    <div style={{ padding: '20px', textAlign: 'center' }}>
      <h2>🧪 Teste do Sentry Frontend</h2>
      <div style={{ marginTop: '20px' }}>
        <button
          onClick={testError}
          style={{
            padding: '10px 20px',
            margin: '10px',
            backgroundColor: '#dc3545',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Testar Erro
        </button>
        <button
          onClick={testCapture}
          style={{
            padding: '10px 20px',
            margin: '10px',
            backgroundColor: '#28a745',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Testar Evento
        </button>
      </div>
      <p>Status: {frontendMonitoring.getStatus().initialized ? '✅ Sentry Ativo' : '❌ Sentry Inativo'}</p>
    </div>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <UnitProvider>
        <Router
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true
          }}
        >
          <Routes>
            {/* Rotas públicas */}
            <Route path="/login" element={<Login />} />
            <Route path="/confirmacao/:token" element={<ConfirmationPage />} />
            <Route path="/" element={<Navigate to="/login" />} />

            {/* Rotas protegidas com layout */}
            <Route element={<PrivateRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/employees" element={<Employees />} />
                <Route path="/master-dashboard" element={<MasterDashboard />} />
                <Route path="/units" element={<UnitsManagement />} />
                <Route path="/my-units" element={<MyUnits />} />
                <Route path="/employees-epi-history/:id" element={<EmployeesEpiHistory />} />
                <Route path="/employees-aso/:id" element={<EmployeesAso />} />
                <Route path="/programas-sst" element={<ProgramasSst />} />
                <Route path="/alerts" element={<Alerts />} />
                <Route path="/equipment" element={<Equipment />} />
                <Route path="/functions" element={<SectorsAndFunctions />} />
                <Route path="/simple-test" element={<SimpleFunctionTest />} />
                <Route path="/trainings" element={<Trainings />} />
                <Route path="/training-deliveries" element={<TrainingDeliveries />} />
                <Route path="/confirmacoes-digitais" element={<DigitalConfirmations />} />
                <Route
                  path="/dashboard-notificacoes"
                  element={
                    <ProtectedRoute allowedTypes={['admin', 'master']} showAccessDenied={true}>
                      <NotificationDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route path="/analytics" element={<AnalyticsDashboard />} />
                <Route path="/analytics/sectors" element={<AnalyticsSectors />} />
                <Route path="/analytics/confirmations" element={<AnalyticsConfirmations />} />
                <Route path="/analytics/employees" element={<AnalyticsEmployees />} />
                <Route path="/analytics/trends" element={<AnalyticsTrends />} />
                <Route path="/analytics/reports" element={<AnalyticsReports />} />
                <Route path="/analytics/advanced" element={<AnalyticsAdvanced />} />
                <Route path="/configuracoes-whatsapp" element={<WhatsAppSettings />} />
                <Route path="/gerenciar-auxiliares" element={<ManageAuxiliares />} />

                <Route path="/backup-management" element={<BackupManagement />} />
                <Route path="/audit" element={<AuditPage />} />
                <Route path="/settings" element={<UserSettings />} />
                <Route path="/test-sentry" element={<SentryTest />} />
              </Route>
            </Route>

            {/* Rota fallback */}
            <Route path="*" element={<Navigate to="/login" />} />
          </Routes>
          <Toaster
            position="top-right"
            richColors
            closeButton
            duration={4000}
          />
          <EnvironmentDebug />
        </Router>
      </UnitProvider>
    </AuthProvider>
  );
};

export default App;
