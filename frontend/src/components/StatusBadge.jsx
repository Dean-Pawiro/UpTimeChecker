import React from 'react';

const StatusBadge = ({ status }) => (
  <span className={`log-badge ${status === 'UP' ? 'up' : 'down'}`}>{status}</span>
);

export default StatusBadge;
