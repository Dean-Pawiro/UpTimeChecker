import React from 'react';
import { formatDateTime } from '../../utils/format';
import { monthLabel } from '../../utils/months';
import { Badge } from '../StatusBadge';

const STATUS = {
  SENT: { label: 'Sent', tone: 'up' },
  FAILED: { label: 'Failed', tone: 'down' },
  SENDING: { label: 'Not sure', tone: 'unknown' },
};

const UpdateHistory = ({ updates }) => (
  <section className="panel">
    <div className="panel-head"><h2>Sent before</h2></div>
    {updates.length === 0 && <p className="empty">No updates sent to this client yet.</p>}
    <div className="rows">
      {updates.map((update) => (
        <div className="row" key={update.id}>
          <div className="row-main">
            <p className="row-title">{monthLabel(update.month)}</p>
            <p className="subtext">{formatDateTime(update.sentAt)} • by {update.sentBy}</p>
            <p className="subtext">To: {update.to}{update.cc && ` • CC: ${update.cc}`}</p>
            {update.attachmentNames.length > 0 && <p className="subtext">Attached: {update.attachmentNames.join(', ')}</p>}
            {update.error && <p className="subtext">{update.error}</p>}
          </div>
          <Badge tone={STATUS[update.status].tone}>{STATUS[update.status].label}</Badge>
        </div>
      ))}
    </div>
  </section>
);

export default UpdateHistory;
