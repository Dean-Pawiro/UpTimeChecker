import React from 'react';
import { formatDuration, formatPercent } from '../../utils/format';
import Stat from '../Stat';
import StatusBadge from '../StatusBadge';

const MonitorStats = ({ monitor, summary }) => {
  const hasChecks = summary.totalChecks > 0;
  return (
    <section className="stats" aria-label="Key figures">
      <Stat title="Status now"><StatusBadge status={monitor.currentStatus} /></Stat>
      <Stat title="For">
        {monitor.currentStatusSinceAt
          ? formatDuration(Date.now() - new Date(monitor.currentStatusSinceAt).getTime())
          : '-'}
      </Stat>
      <Stat title="Uptime">{hasChecks ? formatPercent(summary.availability) : '-'}</Stat>
      <Stat title="Time up">{formatDuration(summary.upDurationMs)}</Stat>
      <Stat title="Time down">{formatDuration(summary.downDurationMs)}</Stat>
      <Stat title="Last response">{monitor.lastResponseTimeMs === null ? '-' : `${monitor.lastResponseTimeMs} ms`}</Stat>
    </section>
  );
};

export default MonitorStats;
