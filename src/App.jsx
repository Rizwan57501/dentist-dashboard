import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login/Login';
import ForgotPassword from './pages/ForgotPassword/ForgotPassword';
import Dashboard from './pages/Dashboard/Dashboard';
import Patients from './pages/Patients/Patients';
import Doctors from './pages/Doctors/Doctors';
import Appointments from './pages/Appointments/Appointments';
import Treatments from './pages/Treatments/Treatments';
import Invoices from './pages/Invoices/Invoices';
import Payments from './pages/Payments/Payments';
import Messages from './pages/Messages/Messages';
import Notifications from './pages/Notifications/Notifications';
import Reports from './pages/Reports/Reports';
import Inventory from './pages/Inventory/Inventory';
import Settings from './pages/Settings/Settings';
import HelpCenter from './pages/HelpCenter/HelpCenter';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Public-only authentication routes */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login"           element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
          </Route>

          {/* Protected clinic dashboard routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard"     element={<Dashboard />} />
              <Route path="/patients"      element={<Patients />} />
              <Route path="/doctors"       element={<Doctors />} />
              <Route path="/appointments"  element={<Appointments />} />
              <Route path="/treatments"    element={<Treatments />} />
              <Route path="/invoices"      element={<Invoices />} />
              <Route path="/payments"      element={<Payments />} />
              <Route path="/messages"      element={<Messages />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/reports"       element={<Reports />} />
              <Route path="/inventory"     element={<Inventory />} />
              <Route path="/settings"      element={<Settings />} />
              <Route path="/help"          element={<HelpCenter />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
