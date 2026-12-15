import React from 'react';
import { Link } from 'react-router';
import { LANGUAGE_LABELS } from '../../utils/clients';
import { formatDateTime, formatPercent } from '../../utils/format';
import { monthLabel } from '../../utils/months';
import StatusBadge from '../StatusBadge';

const ClientMonitor = ({ monitor }) => {
  const name = monitor.name || monitor.url;
  return (
    <li>
      <StatusBadge status={monitor.currentStatus} />
      {monitor.canOpen ? <Link to={`/monitors/${monitor.id}`}>{name}</Link> : <span>{name}</span>}
      <span className="subtext">
        {monitor.uptime30d === null ? 'no checks yet' : `${formatPercent(monitor.uptime30d)} up in 30 days`}
      </span>
    </li>
  );
};

const ClientRow = ({ client, onEdit, onDelete, onAddMonitor }) => (
  <div className="row">
    <div className="row-main">
      <p className="row-title">{client.website || client.name}</p>
      <p className="subtext">
        {[client.website && client.name, client.email, LANGUAGE_LABELS[client.language]].filter(Boolean).join(' • ')}
      </p>
      {client.cc && <p className="subtext">CC: {client.cc}</p>}
      {client.notes && <p className="subtext notes">{client.notes}</p>}
      <p className="subtext">
        Last update sent: {client.lastUpdate
          ? `${monthLabel(client.lastUpdate.month)}, on ${formatDateTime(client.lastUpdate.sentAt)}`
          : 'never'}
      </p>
      {client.monitors.length === 0 ? (
        <p className="subtext">No monitors yet</p>
      ) : (
        <ul className="client-monitors">
          {client.monitors.map((monitor) => <ClientMonitor key={monitor.id} monitor={monitor} />)}
        </ul>
      )}
    </div>
    {client.canEdit && (
      <div className="actions">
        <Link className="btn" to={`/clients/${client.id}/update`}>Send template</Link>
        <button className="btn" type="button" onClick={onAddMonitor}>Add monitor</button>
        <button className="btn" type="button" onClick={onEdit}>Edit</button>
        <button className="btn danger" type="button" onClick={onDelete}>Delete</button>
      </div>
    )}
  </div>
);

export default ClientRow;
