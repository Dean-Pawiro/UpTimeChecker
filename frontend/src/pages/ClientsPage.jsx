import React, { useState } from 'react';
import ClientForm from '../components/client/ClientForm';
import ClientRow from '../components/client/ClientRow';
import DeleteClientDialog from '../components/client/DeleteClientDialog';
import MonitorForm from '../components/MonitorForm';
import PageLayout from '../components/PageLayout';
import { useClients } from '../hooks/useClients';
import { clientLabel } from '../utils/clients';

const matches = (client, search) => (
  [client.name, client.email, client.website, ...client.monitors.flatMap(({ name, url }) => [name, url])]
    .some((value) => value?.toLowerCase().includes(search))
);

// The form at the top of the page. `action` is { type, client }.
const ActionPanel = ({ action, onDone, onCancel }) => {
  const { type, client } = action;
  if (type === 'addMonitor') {
    return (
      <section className="panel">
        <h2>Add Monitor for {clientLabel(client)}</h2>
        <MonitorForm initialClientId={client.id} onSaved={onDone} onCancel={onCancel} />
      </section>
    );
  }
  return (
    <section className="panel">
      <h2>{client ? `Edit ${clientLabel(client)}` : 'Add Client'}</h2>
      <ClientForm client={client} onSaved={onDone} onCancel={onCancel} />
    </section>
  );
};

const ClientsPage = ({ onNavigate, onOpenMonitor, onSendUpdate }) => {
  const { clients, error, reload } = useClients();
  const [action, setAction] = useState(null);
  const [query, setQuery] = useState('');

  const search = query.trim().toLowerCase();
  const visible = (clients || []).filter((client) => matches(client, search));

  const open = (type, client) => {
    setAction({ type, client });
    window.scrollTo({ top: 0 });
  };
  const close = () => setAction(null);
  const finish = () => {
    close();
    reload();
  };

  return (
    <PageLayout current="clients" onNavigate={onNavigate} title="Clients" subtitle="Your clients and their websites">
      {error && <div className="alert error">{error}</div>}

      {action && action.type !== 'delete' && (
        <ActionPanel key={`${action.type}-${action.client?.id}`} action={action} onDone={finish} onCancel={close} />
      )}

      <section className="panel">
        <div className="panel-head split">
          <h2>Client List ({visible.length})</h2>
          <div className="sort-controls">
            <input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or website" aria-label="Search clients" />
            <button className="btn primary" type="button" onClick={() => open('edit')}>Add +</button>
          </div>
        </div>

        {!clients && !error && <p className="subtext">Loading clients...</p>}
        {clients && visible.length === 0 && (
          <p className="empty">{clients.length === 0 ? 'No clients yet. Add your first client.' : 'No matching clients.'}</p>
        )}
        <div className="monitor-table">
          {visible.map((client) => (
            <ClientRow
              key={client.id}
              client={client}
              onEdit={() => open('edit', client)}
              onDelete={() => setAction({ type: 'delete', client })}
              onAddMonitor={() => open('addMonitor', client)}
              onOpenMonitor={onOpenMonitor}
              onSendUpdate={() => onSendUpdate(client.id)}
            />
          ))}
        </div>
      </section>

      {action?.type === 'delete' && (
        <DeleteClientDialog client={action.client} onDeleted={finish} onClose={close} />
      )}
    </PageLayout>
  );
};

export default ClientsPage;
