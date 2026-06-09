import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { ToastProvider } from './components/Toast';

// Public pages
import Home          from './pages/Home';
import Register      from './pages/Register';
import AdminLogin    from './pages/AdminLogin';
import StationLogin  from './pages/StationLogin';
import Notifications from './pages/Notifications';
import Profile       from './pages/Profile';

// Admin pages
import AdminLayout   from './pages/admin/AdminLayout';
import Dashboard     from './pages/admin/Dashboard';
import StationsPage  from './pages/admin/StationsPage';
import QueuesPage    from './pages/admin/QueuesPage';
import UsersPage     from './pages/admin/UsersPage';
import AnalyticsPage from './pages/admin/AnalyticsPage';
import ConfigPage    from './pages/admin/ConfigPage';

// Station admin
import StationAdmin  from './pages/StationAdmin';

// Background mesh
function BgMesh() {
  return <div className="bg-mesh" aria-hidden="true" />;
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <ToastProvider>
        <BgMesh />
        <Routes>
          {/* Public */}
          <Route path="/"              element={<Home />} />
          <Route path="/register"      element={<Register />} />
          <Route path="/admin-login"   element={<AdminLogin />} />
          <Route path="/station-login" element={<StationLogin />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile"       element={<Profile />} />

          {/* Admin (nested) */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index          element={<Dashboard />} />
            <Route path="stations" element={<StationsPage />} />
            <Route path="queues"   element={<QueuesPage />} />
            <Route path="users"    element={<UsersPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="config"   element={<ConfigPage />} />
          </Route>

          {/* Station */}
          <Route path="/station-admin" element={<StationAdmin />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ToastProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
