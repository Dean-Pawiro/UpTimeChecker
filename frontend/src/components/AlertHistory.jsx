import React, { useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_URL;

const RESULT_LABELS = { sent: 'Sent', failed: 'Failed', skipped: 'Not sent' };

const AlertHistory = ({ monitorId, token }) => {
  const [alerts, setAlerts] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    const loadAlerts = async () => {
      setAlerts(null);
      setError('');
      try {
        const response = await fetch(`${API}/monitors/${monitorId}/alerts`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (!isCurrent) return;
        if (response.ok) {
          setAlerts(data.alerts);
        } else {
          setError(data.error || 'Failed to load alert history');
        }
      } catch (_err) {
        if (isCurrent) setError('Failed to load alert history');
      }
    };
    loadAlerts();
    return () => { isCurrent = false; };
  }, [monitorId, token]);

  if (error) return <div className="alert error">{error}</div>;
  if (!alerts) return <p className="subtext">Loading alert history...</p>;
  if (alerts.length === 0) return <p className="subtext">No alerts yet.</p>;

  return (
    <div className="logs-table-wrap">
      <table className="logs-table">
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
              <td>{new Date(alert.attemptedAt).toLocaleString()}</td>
              <td><span className={`log-badge ${alert.alertType === 'UP' ? 'up' : 'down'}`}>{alert.alertType}</span></td>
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
