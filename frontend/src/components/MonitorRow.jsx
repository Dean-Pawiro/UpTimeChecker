import React from 'react';
import { Link } from 'react-router';
import { formatPercent } from '../utils/format';
import StatusBadge from './StatusBadge';

const BAR_CLASS = { UP: 'up', DOWN: 'down' };

// `onDelete` is only there where monitors can be deleted.
const MonitorRow = ({ monitor, onDelete }) => {
  const { avgResponse, bars, upCount, downCount, availability } = monitor.stats24h;
  const hasChecks = upCount + downCount > 0;
  return (
    <div className="row">
      <div className="row-main">
        <div className="row-title">
          <StatusBadge status={monitor.currentStatus} />
          <Link to={`/monitors/${monitor.id}`}>{monitor.name || monitor.url}</Link>
        </div>
        <p className="subtext"><a href={monitor.url} target="_blank" rel="noopener noreferrer">{monitor.url}</a></p>
        <p className="subtext">
          Every {monitor.intervalMinutes} min • average response {avgResponse === null ? 'not known' : `${avgResponse} ms`}
        </p>
        <div className="bars" aria-hidden="true">
          {bars.map((status, index) => <span key={index} className={`bar ${BAR_CLASS[status] || ''}`} />)}
        </div>
        <p className="subtext">
          {hasChecks ? `Last 24 hours: ${formatPercent(availability)} up, ${downCount} of ${upCount + downCount} checks failed` : 'No checks in the last 24 hours'}
        </p>
      </div>
      {onDelete && monitor.canDelete && (
        <button className="btn danger" type="button" onClick={onDelete}>Delete</button>
      )}
    </div>
  );
};

export default MonitorRow;
