import React from 'react';
import { LANGUAGE_LABELS } from '../../utils/clients';
import { formatDateTime } from '../../utils/format';
import { monthLabel } from '../../utils/months';
import StatusBadge from '../StatusBadge';

const ClientMonitor = ({ monitor, onOpen }) => (
  <li className="client-monitor">
    <StatusBadge status={monitor.currentStatus} />
    {monitor.canOpen
      ? <button type="button" className="link-btn" onClick={onOpen}>{monitor.name || monitor.url}</button>
      : <span>{monitor.name || monitor.url}</span>}
    <span className="monitor-meta">
      {monitor.uptime30d === null ? 'no checks yet' : `${monitor.uptime30d}% up in 30 days`}
    </span>
  </li>
);

const ClientRow = ({ client, onEdit, onDelete, onAddMonitor, onOpenMonitor, onSendUpdate }) => (
  <div className="monitor-row client-row">
    <div className="client-main">
      <p className="monitor-title">{client.website || client.name}</p>
      <p className="monitor-meta">
        {[client.website && client.name, client.email, LANGUAGE_LABELS[client.language]].filter(Boolean).join(' • ')}
      </p>
      {client.cc && <p className="monitor-meta">CC: {client.cc}</p>}
      {client.notes && <p className="monitor-meta client-notes">{client.notes}</p>}
      <p className="monitor-meta">
        Last update sent: {client.lastUpdate
          ? `${monthLabel(client.lastUpdate.month)}, on ${formatDateTime(client.lastUpdate.sentAt)}`
          : 'never'}
      </p>
      {client.monitors.length === 0 ? (
        <p className="monitor-meta">No monitors yet.</p>
      ) : (
        <ul className="client-monitors">
          {client.monitors.map((monitor) => (
            <ClientMonitor key={monitor.id} monitor={monitor} onOpen={() => onOpenMonitor(monitor.id)} />
          ))}
        </ul>
      )}
    </div>
    {client.canEdit && (
      <div className="monitor-actions">
        <button className="btn small primary" type="button" onClick={onSendUpdate}>Send template</button>
        <button className="btn small" type="button" onClick={onAddMonitor}>Add monitor</button>
        <button className="btn small" type="button" onClick={onEdit}>Edit</button>
        <button className="btn small danger" type="button" onClick={onDelete}>Delete</button>
      </div>
    )}
  </div>
);

export default ClientRow;
