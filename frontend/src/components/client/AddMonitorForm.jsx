import React, { useState } from 'react';
import { updateMonitor } from '../../api/monitors';
import { useMonitors } from '../../hooks/useMonitors';
import { clientLabel } from '../../utils/clients';
import MonitorForm from '../MonitorForm';
import ErrorMessage from '../ui/ErrorMessage';
import Loading from '../ui/Loading';

const MonitorOptions = ({ label, monitors }) => monitors.length > 0 && (
  <optgroup label={label}>
    {monitors.map((monitor) => <option key={monitor.id} value={monitor.id}>{monitor.name || monitor.url}</option>)}
  </optgroup>
);

const ExistingMonitorForm = ({ client, clients, onSaved, onCancel }) => {
  const { monitors, error: loadError, reload } = useMonitors();
  const [selectedId, setSelectedId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (!monitors) return loadError ? <ErrorMessage message={loadError} onRetry={reload} /> : <Loading label="Loading monitors..." />;

  const options = monitors.filter((monitor) => monitor.canEdit && monitor.clientId !== client.id);
  const selected = options.find((monitor) => monitor.id === Number(selectedId));
  const currentClient = clients.find((other) => other.id === selected?.clientId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      onSaved(await updateMonitor(selected.id, { clientId: client.id }));
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      {options.length === 0 ? (
        <p className="empty">There are no other monitors to choose. Add a new one instead.</p>
      ) : (
        <div className="form-row">
          <label htmlFor="existingMonitor">Monitor</label>
          <select id="existingMonitor" value={selected ? selectedId : ''} onChange={(e) => setSelectedId(e.target.value)} required>
            <option value="">Choose a monitor</option>
            <MonitorOptions label="Without a client" monitors={options.filter((monitor) => !monitor.clientId)} />
            <MonitorOptions label="With another client" monitors={options.filter((monitor) => monitor.clientId)} />
          </select>
        </div>
      )}
      {selected?.clientId && (
        <div className="alert warning" role="status">
          This monitor moves here from {currentClient ? clientLabel(currentClient) : 'another client'}.
        </div>
      )}
      <ErrorMessage message={error} />
      <div className="actions">
        {options.length > 0 && <button className="btn primary" type="submit" disabled={saving}>Add monitor</button>}
        <button className="btn" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};

// Gives a client a monitor that already exists, or a new one.
const AddMonitorForm = ({ client, clients, onSaved, onCancel }) => {
  const [isNew, setIsNew] = useState(false);
  return (
    <div className="form">
      <fieldset className="choices">
        <legend>Which monitor?</legend>
        <label>
          <input type="radio" name="monitorKind" checked={!isNew} onChange={() => setIsNew(false)} />
          Choose an existing monitor
        </label>
        <label>
          <input type="radio" name="monitorKind" checked={isNew} onChange={() => setIsNew(true)} />
          Add a new monitor
        </label>
      </fieldset>
      {isNew
        ? <MonitorForm initialClientId={client.id} onSaved={onSaved} onCancel={onCancel} />
        : <ExistingMonitorForm client={client} clients={clients} onSaved={onSaved} onCancel={onCancel} />}
    </div>
  );
};

export default AddMonitorForm;
