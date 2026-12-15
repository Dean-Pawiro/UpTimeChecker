import React from 'react';
import { useClients } from '../../hooks/useClients';
import { clientLabel, EMPTY_CLIENT } from '../../utils/clients';
import ErrorMessage from '../ui/ErrorMessage';
import ClientFields from './ClientFields';

const NEW_CLIENT = 'new';

/**
 * Chooses the client of a monitor. `value` is { clientId } for an existing client
 * (null for none) or { client } with the details of a new one.
 */
const ClientPicker = ({ value, onChange, currentClientId, allowNone }) => {
  const { clients, error } = useClients();
  // Monitors can only be added to clients you manage, but may stay where they are.
  const options = (clients || []).filter((client) => client.canEdit || client.id === currentClientId);

  const handleSelect = (e) => {
    const selected = e.target.value;
    if (selected === NEW_CLIENT) onChange({ client: EMPTY_CLIENT });
    else onChange({ clientId: selected ? Number(selected) : null });
  };

  return (
    <>
      <div className="form-row">
        <label htmlFor="clientId">Client</label>
        <select
          id="clientId"
          value={value.client ? NEW_CLIENT : value.clientId ?? ''}
          onChange={handleSelect}
          disabled={!clients}
          required={!allowNone}
        >
          <option value="">{clients ? (allowNone ? 'No client' : 'Choose a client') : 'Loading clients...'}</option>
          <option value={NEW_CLIENT}>+ New client</option>
          {options.map((client) => <option key={client.id} value={client.id}>{clientLabel(client)}</option>)}
        </select>
        <ErrorMessage message={error} />
      </div>
      {value.client && <ClientFields client={value.client} onChange={(client) => onChange({ client })} />}
    </>
  );
};

export default ClientPicker;
