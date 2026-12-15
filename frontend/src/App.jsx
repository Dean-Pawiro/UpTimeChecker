import React from 'react';
import { HashRouter, Navigate, Route, Routes, useParams } from 'react-router';
import Loading from './components/ui/Loading';
import { useAuth } from './context/AuthContext';
import ClientsPage from './pages/ClientsPage';
import ClientUpdatePage from './pages/ClientUpdatePage';
import { Login } from './pages/Login';
import MonitorDetails from './pages/MonitorDetails';
import MonitorsPage from './pages/MonitorsPage';
import OverviewDashboard from './pages/OverviewDashboard';
import SettingsPage from './pages/SettingsPage';
import UserManagement from './pages/UserManagement';

// Gives the page the `id` from its address. Another id starts a fresh page.
const WithId = ({ page: Page }) => {
  const id = Number(useParams().id);
  return Number.isInteger(id) && id > 0 ? <Page key={id} id={id} /> : <Navigate to="/" replace />;
};

// The page is in the part of the address after "#", because the backend uses
// addresses like /monitors itself.
function App() {
  const { user, token } = useAuth();

  if (!token) return <Login />;
  if (!user) return <Loading label="Loading..." />;

  const isAdmin = user.role === 'admin';
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<OverviewDashboard />} />
        <Route path="/monitors" element={<MonitorsPage />} />
        <Route path="/monitors/:id" element={<WithId page={MonitorDetails} />} />
        <Route path="/monitors/:id/edit" element={<WithId page={MonitorsPage} />} />
        <Route path="/clients" element={<ClientsPage />} />
        <Route path="/clients/:id/update" element={<WithId page={ClientUpdatePage} />} />
        {isAdmin && <Route path="/users" element={<UserManagement />} />}
        {isAdmin && <Route path="/settings" element={<SettingsPage />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}

export default App;
