import React, { useState } from 'react';
import { createMonitor, updateMonitor } from '../api/monitors';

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
const THRESHOLDS = Array.from({ length: 10 }, (_, i) => i + 1);

// Without a `monitor` the form adds a new one.
const MonitorForm = ({ monitor, onSaved, onCancel }) => {
  const [values, setValues] = useState({
    name: monitor?.name || '',
    url: monitor?.url || '',
    intervalMinutes: monitor?.intervalMinutes ?? 5,
    alertThreshold: monitor?.alertThreshold ?? 2,
    contactName: '',
    contactEmail: '',
  });
  const [error, setError] = useState('');

  const handleChange = (e) => setValues({ ...values, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      name: values.name,
      url: values.url,
      intervalMinutes: Number(values.intervalMinutes),
      alertThreshold: Number(values.alertThreshold),
      // Left out when empty, which keeps an existing contact as it is.
      contactName: values.contactName.trim() || undefined,
      contactEmail: values.contactEmail.trim() || undefined,
    };
    try {
      onSaved(monitor ? await updateMonitor(monitor.id, payload) : await createMonitor(payload));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="monitor-form" onSubmit={handleSubmit}>
      <div className="form-row">
        <label htmlFor="name">Friendly Name</label>
        <input id="name" name="name" type="text" value={values.name} onChange={handleChange} placeholder="Google Main" />
      </div>
      <div className="form-row">
        <label htmlFor="url">Website URL</label>
        <input id="url" name="url" type="text" value={values.url} onChange={handleChange} placeholder="google.com" required />
      </div>
      <div className="form-row">
        <label htmlFor="intervalMinutes">Interval (minutes)</label>
        <select id="intervalMinutes" name="intervalMinutes" value={values.intervalMinutes} onChange={handleChange} required>
          {INTERVALS.map(([minutes, label]) => <option key={minutes} value={minutes}>{label}</option>)}
        </select>
      </div>
      <div className="form-row">
        <label htmlFor="alertThreshold">Send DOWN alert after</label>
        <select id="alertThreshold" name="alertThreshold" value={values.alertThreshold} onChange={handleChange}>
          {THRESHOLDS.map((count) => (
            <option key={count} value={count}>{count} failed {count === 1 ? 'check' : 'checks in a row'}</option>
          ))}
        </select>
      </div>
      <div className="form-row">
        <label htmlFor="contactName">Contact Name (optional)</label>
        <input id="contactName" name="contactName" type="text" value={values.contactName} onChange={handleChange} placeholder="Client Name" />
      </div>
      <div className="form-row">
        <label htmlFor="contactEmail">Contact Email (optional)</label>
        <input id="contactEmail" name="contactEmail" type="email" value={values.contactEmail} onChange={handleChange} placeholder="client@email.com" />
      </div>
      {error && <div className="alert error">{error}</div>}
      <div className="monitor-actions">
        <button className="btn primary" type="submit">{monitor ? 'Update' : 'Add Monitor'}</button>
        <button className="btn ghost" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};

export default MonitorForm;
