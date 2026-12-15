import React from 'react';

const STATUS_CLASS = { UP: 'up', DOWN: 'down' };

const StatusBadge = ({ status }) => (
  <span className={`log-badge ${STATUS_CLASS[status] || 'unknown'}`}>{status}</span>
);

export default StatusBadge;
