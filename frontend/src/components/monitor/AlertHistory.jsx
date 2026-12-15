import React, { useEffect, useState } from 'react';
import { listAlerts } from '../../api/monitors';
import { formatDateTime } from '../../utils/format';
import StatusBadge from '../StatusBadge';
import ErrorMessage from '../ui/ErrorMessage';
import Loading from '../ui/Loading';

const RESULT_LABELS = { sent: 'Sent', failed: 'Failed', skipped: 'Not sent' };

const AlertHistory = ({ monitorId }) => {
  const [alerts, setAlerts] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    setAlerts(null);
    setError('');
    listAlerts(monitorId)
      .then((list) => { if (isCurrent) setAlerts(list); })
      .catch((err) => { if (isCurrent) setError(err.message); });
    return () => { isCurrent = false; };
  }, [monitorId]);

  if (error) return <ErrorMessage message={error} />;
  if (!alerts) return <Loading label="Loading alerts..." />;
  if (alerts.length === 0) return <p className="empty">No alerts yet.</p>;

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Alert</th>
            <th>Recipient</th>
            <th>Result</th>
            <th>Reason</th>
          </tr>
        </thead>
        <tbody>
          {alerts.map((alert) => (
            <tr key={alert.id}>
              <td className="time">{formatDateTime(alert.attemptedAt)}</td>
              <td><StatusBadge status={alert.alertType} /></td>
              <td>{alert.recipientEmail || '-'}</td>
              <td>{RESULT_LABELS[alert.result] || alert.result}</td>
              <td>{alert.error || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AlertHistory;
