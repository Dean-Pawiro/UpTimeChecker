import React, { useState } from 'react';
import Dialog from './Dialog';

// Asks before something that cannot be undone. Stays open with the message when
// `onConfirm` fails; otherwise the caller closes it.
const ConfirmDialog = ({ title, confirmLabel, onConfirm, onClose, children }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setError('');
    setBusy(true);
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Dialog title={title} onClose={onClose} small>
      <div className="dialog-body">
        {children}
        <p className="subtext">This cannot be undone.</p>
      </div>
      {error && <div className="alert error" role="alert">{error}</div>}
      <div className="actions">
        <button type="button" className="btn danger solid" onClick={handleConfirm} disabled={busy}>{confirmLabel}</button>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
      </div>
    </Dialog>
  );
};

export default ConfirmDialog;
