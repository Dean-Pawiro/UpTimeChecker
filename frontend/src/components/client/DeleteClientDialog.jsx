import React, { useState } from 'react';
import { deleteClient } from '../../api/clients';
import { clientLabel } from '../../utils/clients';
import ConfirmDialog from '../ui/ConfirmDialog';

const DeleteClientDialog = ({ client, onDeleted, onClose }) => {
  const [deleteMonitors, setDeleteMonitors] = useState(false);

  const handleDelete = async () => {
    await deleteClient(client.id, { deleteMonitors });
    onDeleted();
  };

  return (
    <ConfirmDialog
      title={`Delete ${clientLabel(client)}?`}
      confirmLabel={deleteMonitors ? 'Delete client and monitors' : 'Delete client'}
      onConfirm={handleDelete}
      onClose={onClose}
    >
      {client.monitors.length > 0 && (
        <fieldset className="choices">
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
    </ConfirmDialog>
  );
};

export default DeleteClientDialog;
