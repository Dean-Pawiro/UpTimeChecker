import React from 'react';

const ICONS = {
  up: 'M3 8.5l3.2 3.2L13 5',
  down: 'M4 4l8 8M12 4l-8 8',
  unknown: 'M3 8h10',
};

// `tone` is up, down or unknown. The icon and text carry the status as well as the colour.
export const Badge = ({ tone, children }) => (
  <span className={`badge ${tone}`}>
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[tone]} />
    </svg>
    {children}
  </span>
);

const TONES = { UP: 'up', DOWN: 'down' };

const StatusBadge = ({ status }) => <Badge tone={TONES[status] || 'unknown'}>{status}</Badge>;

export default StatusBadge;
