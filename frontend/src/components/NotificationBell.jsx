import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { formatDateTime } from '../utils/format';
import StatusBadge from './StatusBadge';

const STORAGE_KEY = 'dismissedOutages';

const readDismissed = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (_err) {
    return [];
  }
};

// A new outage of the same site gets a new key, so it shows up again.
const outageKey = (monitor) => `${monitor.id}@${monitor.currentStatusSinceAt}`;

const BellIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

// Sites that are down now and were not dismissed yet.
const NotificationBell = ({ monitors }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(readDismissed);
  const containerRef = useRef(null);
  const outages = monitors.filter(
    (monitor) => monitor.currentStatus === 'DOWN' && !dismissed.includes(outageKey(monitor)),
  );

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (e) => {
      if (!containerRef.current?.contains(e.target)) setOpen(false);
    };
    const closeOnEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open]);

  const dismiss = (list) => {
    // Forget outages that are over, so the saved list does not keep growing.
    const ongoing = monitors.filter((monitor) => monitor.currentStatus === 'DOWN').map(outageKey);
    const next = [...dismissed.filter((key) => ongoing.includes(key)), ...list.map(outageKey)];
    setDismissed(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const openOutage = (monitor) => {
    dismiss([monitor]);
    navigate(`/monitors/${monitor.id}`);
  };

  return (
    <div ref={containerRef} className="notif">
      <button type="button" className="btn icon notif-bell" onClick={() => setOpen(!open)} aria-label={`Notifications: ${outages.length} new`} aria-expanded={open}>
        <BellIcon />
        {outages.length > 0 && <span className="notif-count">{outages.length}</span>}
      </button>
      {open && (
        <div className="notif-menu">
          <div className="notif-menu-head">
            <span>Notifications</span>
            <button type="button" className="btn" onClick={() => dismiss(outages)} disabled={outages.length === 0}>Clear all</button>
          </div>
          {outages.length === 0 && <div className="notif-empty">No new notifications</div>}
          {outages.map((monitor) => (
            <button type="button" key={monitor.id} className="notif-item" onClick={() => openOutage(monitor)}>
              <strong>{monitor.name || monitor.url}</strong>
              <span><StatusBadge status="DOWN" /></span>
              <span className="subtext">Since {formatDateTime(monitor.currentStatusSinceAt)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
