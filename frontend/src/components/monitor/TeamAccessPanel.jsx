import React, { useState } from 'react';
import { addShare, removeShare, updateShare } from '../../api/monitors';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../ui/ConfirmDialog';
import ErrorMessage from '../ui/ErrorMessage';
import SelectField from '../ui/SelectField';
import TextField from '../ui/TextField';

const ROLES = [['viewer', 'Viewer: can look'], ['admin', 'Admin: can also edit']];

const ShareRow = ({ share, onRoleChange, onRemove }) => (
  <div className="row">
    <div className="row-main">
      <p className="row-title">{share.user?.name || share.user?.email || 'Unknown user'}</p>
      <p className="subtext">{share.user?.email}</p>
    </div>
    <div className="actions">
      <select className="input" aria-label={`Role of ${share.user?.email}`} value={share.role} onChange={(e) => onRoleChange(e.target.value)}>
        {ROLES.map(([role, label]) => <option key={role} value={role}>{label}</option>)}
      </select>
      <button type="button" className="btn danger" onClick={onRemove}>Remove</button>
    </div>
  </div>
);

const TeamAccessPanel = ({ monitorId, owner, shares, loadError, onChanged }) => {
  const showToast = useToast();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('viewer');
  const [removing, setRemoving] = useState(null);
  const [error, setError] = useState('');

  const handleInvite = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await addShare(monitorId, email, role);
      showToast(`${email} now has access`);
      setEmail('');
      await onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRoleChange = async (share, newRole) => {
    setError('');
    try {
      await updateShare(monitorId, share.id, newRole);
      showToast('Role saved');
      await onChanged();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemove = async () => {
    await removeShare(monitorId, removing.id);
    setRemoving(null);
    showToast('Access removed');
    await onChanged();
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Who has access</h2>
        {owner && <p className="subtext">Owner: {owner.name || owner.email} ({owner.email})</p>}
      </div>
      <ErrorMessage message={error || loadError} />

      <form className="filters" onSubmit={handleInvite}>
        <TextField id="inviteEmail" label="Email of an existing user" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teammate@example.com" required />
        <SelectField id="inviteRole" label="Role" options={ROLES} value={role} onChange={(e) => setRole(e.target.value)} />
        <div className="actions">
          <button type="submit" className="btn primary">Give access</button>
        </div>
      </form>

      {shares.length === 0 && !loadError && <p className="empty">Not shared with anyone yet.</p>}
      <div className="rows">
        {shares.map((share) => (
          <ShareRow
            key={share.id}
            share={share}
            onRoleChange={(newRole) => handleRoleChange(share, newRole)}
            onRemove={() => setRemoving(share)}
          />
        ))}
      </div>

      {removing && (
        <ConfirmDialog title="Remove access?" confirmLabel="Remove access" onConfirm={handleRemove} onClose={() => setRemoving(null)}>
          <p>{removing.user?.email} can no longer see this monitor.</p>
        </ConfirmDialog>
      )}
    </section>
  );
};

export default TeamAccessPanel;
