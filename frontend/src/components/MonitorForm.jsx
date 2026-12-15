import React, { useState } from 'react';
import { createMonitor, updateMonitor } from '../api/monitors';
import ClientPicker from './client/ClientPicker';
import ErrorMessage from './ui/ErrorMessage';
import SelectField from './ui/SelectField';
import TextField from './ui/TextField';

const INTERVALS = [
  [1, '1 minute'],
  [5, '5 minutes'],
  [10, '10 minutes'],
  [15, '15 minutes'],
  [30, '30 minutes'],
  [60, '1 hour'],
  [120, '2 hours'],
  [240, '4 hours'],
  [720, '12 hours'],
  [1440, '24 hours'],
];
const THRESHOLDS = Array.from({ length: 10 }, (_, i) => [i + 1, i === 0 ? '1 failed check' : `${i + 1} failed checks in a row`]);

// Without a `monitor` the form adds a new one.
const MonitorForm = ({ monitor, initialClientId = null, onSaved, onCancel }) => {
  const [values, setValues] = useState({
    name: monitor?.name || '',
    url: monitor?.url || '',
    intervalMinutes: monitor?.intervalMinutes ?? 5,
    alertThreshold: monitor?.alertThreshold ?? 2,
  });
  const [chosenClient, setChosenClient] = useState({ clientId: monitor?.clientId ?? initialClientId });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setValues({ ...values, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    const payload = {
      name: values.name,
      url: values.url,
      intervalMinutes: Number(values.intervalMinutes),
      alertThreshold: Number(values.alertThreshold),
      ...chosenClient,
    };
    try {
      onSaved(monitor ? await updateMonitor(monitor.id, payload) : await createMonitor(payload));
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <TextField id="name" name="name" label="Name (optional)" value={values.name} onChange={handleChange} placeholder="My website" maxLength={255} />
      <TextField id="url" name="url" label="Website URL" value={values.url} onChange={handleChange} placeholder="example.com" required />
      <div className="field-group">
        <SelectField id="intervalMinutes" name="intervalMinutes" label="Check every" options={INTERVALS} value={values.intervalMinutes} onChange={handleChange} />
        <SelectField id="alertThreshold" name="alertThreshold" label="Send DOWN alert after" options={THRESHOLDS} value={values.alertThreshold} onChange={handleChange} />
      </div>
      <ClientPicker
        value={chosenClient}
        onChange={setChosenClient}
        currentClientId={monitor?.clientId}
        allowNone={Boolean(monitor)}
      />
      <ErrorMessage message={error} />
      <div className="actions">
        <button className="btn primary" type="submit" disabled={saving}>{monitor ? 'Save monitor' : 'Add monitor'}</button>
        <button className="btn" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};

export default MonitorForm;
