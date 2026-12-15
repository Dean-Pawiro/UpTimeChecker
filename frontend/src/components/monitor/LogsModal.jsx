import React from 'react';
import StatusBadge from '../StatusBadge';

// `logs` is null while loading.
const LogsModal = ({ title, logs, error, onClose }) => (
  <div className="calendar-modal-bg" onClick={onClose}>
    <div className="calendar-modal" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
      <button type="button" className="close-btn" aria-label="Close" onClick={onClose}>&times;</button>
      <h3>{title}</h3>
      {error && <div className="alert error">{error}</div>}
      {!error && !logs && <p className="subtext">Loading logs...</p>}
      {logs?.length === 0 && <p className="subtext">No logs for this period.</p>}
      {logs?.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Status</th>
              <th>Response (ms)</th>
              <th>Error</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td>{new Date(log.checkedAt).toLocaleTimeString()}</td>
                <td><StatusBadge status={log.status} /></td>
                <td>{log.responseTimeMs ?? '-'}</td>
                <td>{log.error || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
);

export default LogsModal;
