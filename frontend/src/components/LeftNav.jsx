import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import AppVersion from './AppVersion';
import Brand from './Brand';
import Icon from './ui/Icon';

const LINKS = [
  { to: '/', label: 'Dashboard' },
  { to: '/monitors', label: 'Monitors' },
  { to: '/clients', label: 'Clients' },
  { to: '/users', label: 'Users', adminOnly: true },
  { to: '/settings', label: 'Settings', adminOnly: true },
];

// On a small screen the links are behind a menu button. Every page has its own
// LeftNav, so the menu is closed again after opening a page.
const LeftNav = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const links = LINKS.filter((link) => user.role === 'admin' || !link.adminOnly);

  // The next person who logs in starts on the dashboard.
  const handleLogout = () => {
    navigate('/');
    logout();
  };

  return (
    <header className="left-nav">
      <div className="nav-bar">
        <Link to="/" className="brand"><Brand /></Link>
        <button type="button" className="btn nav-toggle" aria-expanded={open} aria-controls="nav-menu" onClick={() => setOpen(!open)}>
          <Icon name="menu" />Menu
        </button>
      </div>

      <nav id="nav-menu" className={`nav-menu ${open ? 'open' : ''}`} aria-label="Main menu">
        {links.map(({ to, label }) => (
          <NavLink key={to} to={to} end={to === '/'} className="nav-link" onClick={() => setOpen(false)}>{label}</NavLink>
        ))}
        <div className="nav-footer">
          <p className="nav-user">{user.name}</p>
          <button type="button" className="btn" onClick={handleLogout}>Log out</button>
          <AppVersion />
        </div>
      </nav>
    </header>
  );
};

export default LeftNav;
