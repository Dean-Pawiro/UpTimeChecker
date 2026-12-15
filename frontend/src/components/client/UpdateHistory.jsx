import React from 'react';
import { formatDateTime } from '../../utils/format';
import { monthLabel } from '../../utils/months';

const STATUS = {
  SENT: { label: 'Sent', className: 'up' },
  FAILED: { label: 'Failed', className: 'down' },
  SENDING: { label: 'Not sure', className: 'unknown' },
};

const UpdateHistory = ({ updates }) => (
  <section className="panel">
    <h2>Sent Before</h2>
    {updates.length === 0 && <p className="empty">No updates sent to this client yet.</p>}
    <div className="monitor-table">
      {updates.map((update) => (
        <div className="monitor-row client-row" key={update.id}>
          <div className="client-main">
            <p className="monitor-title">{monthLabel(update.month)}</p>
            <p className="monitor-meta">{formatDateTime(update.sentAt)} • by {update.sentBy}</p>
            <p className="monitor-meta">To: {update.to}{update.cc && ` • CC: ${update.cc}`}</p>
            {update.attachmentNames.length > 0 && <p className="monitor-meta">Attached: {update.attachmentNames.join(', ')}</p>}
            {update.error && <p className="monitor-meta">{update.error}</p>}
          </div>
          <span className={`log-badge ${STATUS[update.status].className}`}>{STATUS[update.status].label}</span>
        </div>
      ))}
    </div>
  </section>
);

export default UpdateHistory;
