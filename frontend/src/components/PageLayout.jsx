import React from 'react';
import { useAuth } from '../context/AuthContext';
import LeftNav from './LeftNav';
import '../pages/UptimeDark.css';

// The frame around every page: menu, title bar and logout button.
const PageLayout = ({ current, onNavigate, title, subtitle, actions, className = '', children }) => {
  const { user, logout } = useAuth();
  return (
    <div className="dark-bg app-shell">
      <LeftNav current={current} isAdmin={user?.role === 'admin'} onNavigate={onNavigate} />
      <main className={`content-area uptime-page ${className}`}>
        <header className="topbar">
          <div>
            <h1>{title}</h1>
            <p className="subtext">{subtitle}</p>
          </div>
          <div className="topbar-actions" style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 16 }}>
            {actions}
            <button type="button" className="btn danger" onClick={logout}>Logout</button>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
};

export default PageLayout;
