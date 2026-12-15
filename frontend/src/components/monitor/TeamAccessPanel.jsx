import React, { useState } from 'react';
import { addShare, removeShare, updateShare } from '../../api/monitors';

const RoleOptions = () => (
  <>
    <option value="viewer">viewer</option>
    <option value="admin">admin</option>
  </>
);

const TeamAccessPanel = ({ monitorId, owner, shares, loadError, onChanged }) => {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('viewer');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const run = async (action, successMessage) => {
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(successMessage);
      await onChanged();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  };

  const invite = async (e) => {
    e.preventDefault();
    const invited = await run(() => addShare(monitorId, inviteEmail, inviteRole), 'Access added');
    if (invited) setInviteEmail('');
  };

  return (
    <section className="panel">
      <div className="panel-head split">
        <h2>Team Access</h2>
      </div>

      {(error || loadError) && <div className="alert error">{error || loadError}</div>}
      {message && <div className="alert success">{message}</div>}

      {owner && (
        <p className="subtext">Owner: {owner.name || owner.email} ({owner.email})</p>
      )}

      <form className="logs-filter-row" onSubmit={invite}>
        <div className="form-row">
          <label htmlFor="inviteEmail">Invite User (Email)</label>
          <input id="inviteEmail" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="teammate@example.com" required />
        </div>
        <div className="form-row">
          <label htmlFor="inviteRole">Role</label>
          <select id="inviteRole" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
            <RoleOptions />
          </select>
        </div>
        <div className="monitor-actions">
          <button type="submit" className="btn primary">Invite</button>
        </div>
      </form>

      <div className="logs-table-wrap">
        <table className="logs-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {shares.length === 0 && (
              <tr>
                <td colSpan="4">No shared users yet.</td>
              </tr>
            )}
            {shares.map((share) => (
              <tr key={share.id}>
                <td>{share.user?.name || '-'}</td>
                <td>{share.user?.email || '-'}</td>
                <td>
                  <select
                    aria-label={`Role of ${share.user?.email}`}
                    value={share.role}
                    onChange={(e) => run(() => updateShare(monitorId, share.id, e.target.value), 'Role updated')}
                  >
                    <RoleOptions />
                  </select>
                </td>
                <td>
                  <button
                    type="button"
                    className="btn small danger"
                    onClick={() => run(() => removeShare(monitorId, share.id), 'Shared access removed')}
                  >
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export default TeamAccessPanel;
