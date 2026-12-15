import React, { useEffect, useState } from 'react';
import { useAuth } from './context/AuthContext';
import ClientsPage from './pages/ClientsPage';
import ClientUpdatePage from './pages/ClientUpdatePage';
import { Login } from './pages/Login';
import MonitorDetails from './pages/MonitorDetails';
import MonitorsPage from './pages/MonitorsPage';
import OverviewDashboard from './pages/OverviewDashboard';
import SettingsPage from './pages/SettingsPage';
import UserManagement from './pages/UserManagement';
import './App.css';

// Alert emails link to /?monitor=<id>.
const getLinkedMonitorId = () => {
  const id = Number(new URLSearchParams(window.location.search).get('monitor'));
  return Number.isInteger(id) && id > 0 ? id : null;
};

const ADMIN_PAGES = { users: UserManagement, settings: SettingsPage };

function App() {
  const { user, token } = useAuth();
  // The open page. Pages about one monitor or client also carry its id.
  const [view, setView] = useState(() => {
    const monitorId = getLinkedMonitorId();
    return monitorId ? { page: 'details', monitorId } : { page: 'dashboard' };
  });

  // Once a linked monitor is open, drop the link so a refresh does not jump back to it.
  useEffect(() => {
    if (user && window.location.search) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [user]);

  if (!token || !user) {
    return <Login />;
  }

  const navigate = (page) => setView({ page });
  const openMonitor = (monitorId) => setView({ page: 'details', monitorId });

  if (view.page === 'details') {
    return (
      <MonitorDetails
        key={view.monitorId}
        monitorId={view.monitorId}
        onNavigate={navigate}
        onEditMonitor={(monitorId) => setView({ page: 'monitors', monitorId })}
      />
    );
  }

  if (view.page === 'monitors') {
    return (
      <MonitorsPage
        key={view.monitorId}
        editMonitorId={view.monitorId}
        onNavigate={navigate}
        onOpenMonitor={openMonitor}
      />
    );
  }

  if (view.page === 'clients') {
    return (
      <ClientsPage
        onNavigate={navigate}
        onOpenMonitor={openMonitor}
        onSendUpdate={(clientId) => setView({ page: 'clientUpdate', clientId })}
      />
    );
  }

  if (view.page === 'clientUpdate') {
    return <ClientUpdatePage key={view.clientId} clientId={view.clientId} onNavigate={navigate} />;
  }

  const AdminPage = user.role === 'admin' ? ADMIN_PAGES[view.page] : null;
  if (AdminPage) {
    return <AdminPage onNavigate={navigate} />;
  }

  return <OverviewDashboard onNavigate={navigate} onOpenMonitor={openMonitor} />;
}

export default App;
