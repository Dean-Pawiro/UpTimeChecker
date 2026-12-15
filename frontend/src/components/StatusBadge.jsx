import React from 'react';
import Icon from './ui/Icon';

const ICONS = { up: 'check', down: 'close', unknown: 'minus' };

// `tone` is up, down or unknown. The icon and text carry the status as well as the
// colour. Only down is filled in, so a problem stands out in a list.
export const Badge = ({ tone, children }) => (
  <span className={`badge ${tone}`}>
    <Icon name={ICONS[tone]} />
    {children}
  </span>
);

const TONES = { UP: 'up', DOWN: 'down' };

const StatusBadge = ({ status }) => <Badge tone={TONES[status] || 'unknown'}>{status}</Badge>;

export default StatusBadge;
