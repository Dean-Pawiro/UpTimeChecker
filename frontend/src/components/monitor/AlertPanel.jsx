import React, { useEffect, useState } from 'react';
import { setAlertRecipients } from '../../api/monitors';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/format';
import DetailList from '../ui/DetailList';
import ErrorMessage from '../ui/ErrorMessage';
import AlertHistory from './AlertHistory';

const RecipientForm = ({ monitor, people, onMonitorChange }) => {
  const showToast = useToast();
  const [selectedIds, setSelectedIds] = useState(monitor.alertRecipientUserIds);
  const [error, setError] = useState('');

  useEffect(() => {
    setSelectedIds(monitor.alertRecipientUserIds);
  }, [monitor.alertRecipientUserIds]);

  const toggle = (id) => setSelectedIds((current) => (
    current.includes(id) ? current.filter((other) => other !== id) : [...current, id]
  ));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (selectedIds.length === 0) {
      setError('Choose at least one person');
      return;
    }
    try {
      onMonitorChange(await setAlertRecipients(monitor.id, selectedIds));
      showToast('Alert recipients saved');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <fieldset className="choices">
        <legend>Who gets the alerts? If nobody was ever chosen, the owner does.</legend>
        {people.map((person) => (
          <label key={person.id}>
            <input type="checkbox" checked={selectedIds.includes(person.id)} onChange={() => toggle(person.id)} />
            {person.name || person.email} ({person.email})
          </label>
        ))}
      </fieldset>
      <ErrorMessage message={error} />
      <div className="actions">
        <button type="submit" className="btn primary">Save recipients</button>
      </div>
    </form>
  );
};

const AlertPanel = ({ monitor, people, onMonitorChange }) => (
  <section className="panel">
    <div className="panel-head"><h2>Email alerts</h2></div>

    {monitor.canManageShares && (
      <RecipientForm monitor={monitor} people={people} onMonitorChange={onMonitorChange} />
    )}

    <div className="alert-summary">
      <DetailList
        items={[
          ['Last status change', monitor.lastStatusChangeTo
            && `${monitor.lastStatusChangeFrom} to ${monitor.lastStatusChangeTo}, ${formatDateTime(monitor.lastStatusChangeAt)}`],
          ['Last alert sent', monitor.lastAlertSentAt
            ? `${monitor.lastAlertStatus || ''} ${formatDateTime(monitor.lastAlertSentAt)}`
            : 'Never'],
        ]}
      />
    </div>
    <ErrorMessage message={monitor.lastAlertError && `Last alert error: ${monitor.lastAlertError}`} />

    <AlertHistory monitorId={monitor.id} />
  </section>
);

export default AlertPanel;
