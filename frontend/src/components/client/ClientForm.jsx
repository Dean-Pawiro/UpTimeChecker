import React, { useState } from 'react';
import { createClient, updateClient } from '../../api/clients';
import { EMPTY_CLIENT } from '../../utils/clients';
import ErrorMessage from '../ui/ErrorMessage';
import ClientFields from './ClientFields';

// Without a `client` the form adds a new one.
const ClientForm = ({ client, onSaved, onCancel }) => {
  const [values, setValues] = useState({
    name: client?.name ?? EMPTY_CLIENT.name,
    email: client?.email ?? EMPTY_CLIENT.email,
    website: client?.website ?? EMPTY_CLIENT.website,
    cc: client?.cc ?? EMPTY_CLIENT.cc,
    language: client?.language ?? EMPTY_CLIENT.language,
    notes: client?.notes ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      onSaved(client ? await updateClient(client.id, values) : await createClient(values));
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <ClientFields client={values} onChange={setValues} />
      <div className="form-row">
        <label htmlFor="clientNotes">Notes (optional, not shown to the client)</label>
        <textarea id="clientNotes" rows={3} value={values.notes} onChange={(e) => setValues({ ...values, notes: e.target.value })} maxLength={5000} />
      </div>
      <ErrorMessage message={error} />
      <div className="actions">
        <button className="btn primary" type="submit" disabled={saving}>{client ? 'Save client' : 'Add client'}</button>
        <button className="btn" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};

export default ClientForm;
