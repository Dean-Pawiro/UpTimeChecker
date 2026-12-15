import React from 'react';
import AppVersion from './AppVersion';

const LINKS = [
  { page: 'dashboard', label: 'Dashboard' },
  { page: 'monitors', label: 'Monitors' },
  { page: 'clients', label: 'Clients' },
  { page: 'users', label: 'Users', adminOnly: true },
  { page: 'settings', label: 'Settings', adminOnly: true },
];

const LeftNav = ({ current, isAdmin, onNavigate }) => (
  <aside className="left-nav">
    <div className="brand-block">
      <div className="brand-dot" />
      <h2>UpTimeChecker</h2>
    </div>

    <nav className="nav-links">
      {LINKS.filter((link) => isAdmin || !link.adminOnly).map((link) => (
        <button
          key={link.page}
          type="button"
          className={`nav-link ${current === link.page ? 'active' : ''}`}
          onClick={() => onNavigate(link.page)}
        >
          {link.label}
        </button>
      ))}
    </nav>

    <AppVersion />
  </aside>
);

export default LeftNav;
