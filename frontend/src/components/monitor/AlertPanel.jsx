import React, { useEffect, useState } from 'react';
import { setAlertRecipients } from '../../api/monitors';
import { formatDateTime } from '../../utils/format';
import AlertHistory from './AlertHistory';

const RecipientForm = ({ monitor, people, onMonitorChange }) => {
  const [selectedIds, setSelectedIds] = useState(monitor.alertRecipientUserIds.map(String));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedIds(monitor.alertRecipientUserIds.map(String));
  }, [monitor.alertRecipientUserIds]);

  const save = async () => {
    setError('');
    setMessage('');
    if (selectedIds.length === 0) {
      setError('Please select at least one recipient');
      return;
    }
    try {
      onMonitorChange(await setAlertRecipients(monitor.id, selectedIds.map(Number)));
      setMessage('Alert recipient updated');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      {error && <div className="alert error">{error}</div>}
      {message && <div className="alert success">{message}</div>}
      <div className="logs-filter-row">
        <div className="form-row">
          <label htmlFor="alertRecipientUserIds">Alert Recipient Users</label>
          <select
            id="alertRecipientUserIds"
            multiple
            value={selectedIds}
            onChange={(e) => setSelectedIds(Array.from(e.target.selectedOptions, (option) => option.value))}
          >
            {people.map((person) => (
              <option key={person.id} value={String(person.id)}>
                {person.name || person.email} ({person.email})
              </option>
            ))}
          </select>
          <p className="subtext">Hold Ctrl (or Cmd) to select multiple users. With nobody selected, alerts go to the owner.</p>
        </div>
        <div className="monitor-actions">
          <button type="button" className="btn primary" onClick={save}>Save Recipient</button>
        </div>
      </div>
    </>
  );
};

const AlertPanel = ({ monitor, people, onMonitorChange }) => (
  <section className="panel">
    <div className="panel-head split">
      <h2>Email Alert Status</h2>
    </div>

    {monitor.canManageShares && (
      <RecipientForm monitor={monitor} people={people} onMonitorChange={onMonitorChange} />
    )}

    <div className="log-meta-grid">
      <p className="subtext">Last transition: {monitor.lastStatusChangeTo ? `${monitor.lastStatusChangeFrom} -> ${monitor.lastStatusChangeTo}` : 'N/A'}</p>
      <p className="subtext">Transition time: {formatDateTime(monitor.lastStatusChangeAt)}</p>
      <p className="subtext">Last alert sent: {formatDateTime(monitor.lastAlertSentAt)}</p>
      <p className="subtext">Last alert status: {monitor.lastAlertStatus || 'N/A'}</p>
    </div>
    {monitor.lastAlertError && (
      <div className="alert error" style={{ marginTop: 12 }}>
        Last alert error: {monitor.lastAlertError}
      </div>
    )}

    <AlertHistory monitorId={monitor.id} />
  </section>
);

export default AlertPanel;
