import React from 'react';
import { formatTime } from '../../utils/format';
import StatusBadge from '../StatusBadge';
import Dialog from '../ui/Dialog';
import ErrorMessage from '../ui/ErrorMessage';
import Loading from '../ui/Loading';

// `logs` is missing while loading.
const LogsModal = ({ title, logs, error, onClose }) => (
  <Dialog title={title} onClose={onClose}>
    <ErrorMessage message={error} />
    {!error && !logs && <Loading label="Loading checks..." />}
    {logs?.length === 0 && <p className="empty">No checks in this period</p>}
    {logs?.length > 0 && (
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Status</th>
              <th>Response</th>
              <th>Message</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="time">{formatTime(log.checkedAt)}</td>
                <td><StatusBadge status={log.status} /></td>
                <td className="time">{log.responseTimeMs === null ? '-' : `${log.responseTimeMs} ms`}</td>
                <td>{log.error || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </Dialog>
);

export default LogsModal;
