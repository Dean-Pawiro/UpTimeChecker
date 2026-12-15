import React, { useState } from 'react';
import { deleteClient } from '../../api/clients';
import { clientLabel } from '../../utils/clients';

const DeleteClientDialog = ({ client, onDeleted, onClose }) => {
  const [deleteMonitors, setDeleteMonitors] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async () => {
    setError('');
    setDeleting(true);
    try {
      await deleteClient(client.id, { deleteMonitors });
      onDeleted();
    } catch (err) {
      setError(err.message);
      setDeleting(false);
    }
  };

  return (
    <div className="calendar-modal-bg" onClick={onClose}>
      <div className="calendar-modal" role="dialog" aria-label="Delete client" onClick={(e) => e.stopPropagation()}>
        <h3>Delete {clientLabel(client)}?</h3>
        {client.monitors.length > 0 && (
          <fieldset className="dialog-choices">
            <legend>What should happen to the monitors?</legend>
            <label>
              <input type="radio" name="monitors" checked={!deleteMonitors} onChange={() => setDeleteMonitors(false)} />
              Keep them, without a client
            </label>
            <label>
              <input type="radio" name="monitors" checked={deleteMonitors} onChange={() => setDeleteMonitors(true)} />
              Delete them too, with all their logs: {client.monitors.map((monitor) => monitor.name || monitor.url).join(', ')}
            </label>
          </fieldset>
        )}
        <p className="subtext">This cannot be undone.</p>
        {error && <div className="alert error">{error}</div>}
        <div className="monitor-actions">
          <button type="button" className="btn danger" onClick={handleDelete} disabled={deleting}>
            {deleteMonitors ? 'Delete client and monitors' : 'Delete client'}
          </button>
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
};

export default DeleteClientDialog;
