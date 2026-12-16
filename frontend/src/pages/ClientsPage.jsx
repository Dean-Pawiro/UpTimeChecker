import React, { useState } from 'react';
import AddMonitorForm from '../components/client/AddMonitorForm';
import ClientForm from '../components/client/ClientForm';
import ClientRow from '../components/client/ClientRow';
import DeleteClientDialog from '../components/client/DeleteClientDialog';
import PageLayout from '../components/PageLayout';
import ErrorMessage from '../components/ui/ErrorMessage';
import Loading from '../components/ui/Loading';
import { useToast } from '../context/ToastContext';
import { useClients } from '../hooks/useClients';
import { clientLabel } from '../utils/clients';

const matches = (client, search) => (
  [client.name, client.email, client.website, ...client.monitors.flatMap(({ name, url }) => [name, url])]
    .some((value) => value?.toLowerCase().includes(search))
);

const doneMessage = ({ type, client }) => {
  if (type === 'delete') return `${clientLabel(client)} deleted`;
  if (type === 'addMonitor') return `Monitor added for ${clientLabel(client)}`;
  return client ? 'Client saved' : 'Client added';
};

// The form at the top of the page. `action` is { type, client }.
const ActionPanel = ({ action, clients, onDone, onCancel }) => {
  const { type, client } = action;
  if (type === 'addMonitor') {
    return (
      <section className="panel">
        <div className="panel-head"><h2>Add monitor for {clientLabel(client)}</h2></div>
        <AddMonitorForm client={client} clients={clients} onSaved={onDone} onCancel={onCancel} />
      </section>
    );
  }
  return (
    <section className="panel">
      <div className="panel-head"><h2>{client ? `Edit ${clientLabel(client)}` : 'Add client'}</h2></div>
      <ClientForm client={client} onSaved={onDone} onCancel={onCancel} />
    </section>
  );
};

const ClientsPage = () => {
  const showToast = useToast();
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
    showToast(doneMessage(action));
    close();
    reload();
  };

  return (
    <PageLayout
      title="Clients"
      subtitle="Your clients and their websites"
      actions={<button className="btn primary" type="button" onClick={() => open('edit')}>Add client</button>}
    >
      <ErrorMessage message={error} onRetry={reload} />

      {action && action.type !== 'delete' && (
        <ActionPanel key={`${action.type}-${action.client?.id}`} action={action} clients={clients} onDone={finish} onCancel={close} />
      )}

      <section className="panel">
        <div className="panel-head">
          <h2>All clients{clients && ` (${visible.length})`}</h2>
          <div className="toolbar">
            <input className="input search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search by name or website" />
          </div>
        </div>

        {!clients && !error && <Loading label="Loading clients..." />}
        {clients && visible.length === 0 && (
          <p className="empty">{clients.length === 0 ? 'No clients yet. Add your first client.' : 'No client matches your search'}</p>
        )}
        <div className="rows">
          {visible.map((client) => (
            <ClientRow
              key={client.id}
              client={client}
              onEdit={() => open('edit', client)}
              onDelete={() => setAction({ type: 'delete', client })}
              onAddMonitor={() => open('addMonitor', client)}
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
