import React, { useEffect, useRef, useState } from 'react';
import { formatDateTime } from '../utils/format';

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
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#e8f0ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

// Sites that are down now and were not dismissed yet.
const NotificationBell = ({ monitors, onOpenMonitor }) => {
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
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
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
    onOpenMonitor(monitor.id);
  };

  return (
    <div ref={containerRef} className="notif">
      <button type="button" className="notif-bell" onClick={() => setOpen(!open)} aria-label="Notifications" aria-expanded={open}>
        <BellIcon />
        {outages.length > 0 && <span className="notif-count">{outages.length}</span>}
      </button>
      {open && (
        <div className="notif-menu">
          <div className="notif-menu-head">
            <span>Notifications</span>
            <button type="button" className="btn small" onClick={() => dismiss(outages)}>Clear All</button>
          </div>
          {outages.length === 0 && <div className="notif-empty">No new notifications</div>}
          {outages.map((monitor) => (
            <button type="button" key={monitor.id} className="notif-item" onClick={() => openOutage(monitor)}>
              <strong>{monitor.name || monitor.url}</strong>
              <span>Status: DOWN</span>
              <small>{formatDateTime(monitor.currentStatusSinceAt)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
