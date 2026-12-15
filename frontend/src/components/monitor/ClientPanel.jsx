import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getClient } from '../../api/clients';
import { LANGUAGE_LABELS } from '../../utils/clients';
import DetailList from '../ui/DetailList';
import ErrorMessage from '../ui/ErrorMessage';
import Loading from '../ui/Loading';

const ClientPanel = ({ clientId }) => {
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
      <div className="panel-head">
        <h2>Client</h2>
        <Link to="/clients" className="btn">All clients</Link>
      </div>
      <ErrorMessage message={error} />
      {!clientId && <p className="empty">This monitor has no client yet. Choose one with Edit monitor.</p>}
      {clientId && !client && !error && <Loading label="Loading client..." />}
      {client && (
        <DetailList
          items={[
            ['Website or company', client.website],
            ['Contact', client.name],
            ['Email', client.email],
            ['CC', client.cc],
            ['Email language', LANGUAGE_LABELS[client.language]],
          ]}
        />
      )}
    </section>
  );
};

export default ClientPanel;
