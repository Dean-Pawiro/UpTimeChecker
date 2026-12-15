import React, { useEffect, useState } from 'react';
import { getClient } from '../../api/clients';
import { LANGUAGE_LABELS } from '../../utils/clients';

const ClientDetails = ({ client }) => (
  <div className="log-meta-grid">
    {client.website && <p className="subtext">Website or company: {client.website}</p>}
    <p className="subtext">Contact: {client.name}</p>
    <p className="subtext">Email: {client.email}</p>
    {client.cc && <p className="subtext">CC: {client.cc}</p>}
    <p className="subtext">Email language: {LANGUAGE_LABELS[client.language]}</p>
  </div>
);

const ClientPanel = ({ clientId, onOpenClients }) => {
  const [client, setClient] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!clientId) return undefined;
    let isCurrent = true;
    getClient(clientId)
      .then((data) => { if (isCurrent) setClient(data); })
      .catch((err) => { if (isCurrent) setError(err.message); });
    return () => { isCurrent = false; };
  }, [clientId]);

  return (
    <section className="panel">
      <div className="panel-head split">
        <h2>Client</h2>
        <button type="button" className="btn" onClick={onOpenClients}>All clients</button>
      </div>
      {error && <div className="alert error">{error}</div>}
      {!clientId && <p className="subtext">This monitor has no client yet. Use Edit Monitor to choose one.</p>}
      {clientId && !client && !error && <p className="subtext">Loading...</p>}
      {client && <ClientDetails client={client} />}
    </section>
  );
};

export default ClientPanel;
