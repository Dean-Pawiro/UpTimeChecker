import React from 'react';
import { formatDuration } from '../../utils/format';

const STATUS_CLASS = { UP: 'good', DOWN: 'bad' };

const Stat = ({ title, className = '', children }) => (
  <article className="stat-card">
    <h3>{title}</h3>
    <p className={`stat-number ${className}`}>{children}</p>
  </article>
);

const MonitorStats = ({ monitor, summary }) => (
  <section className="stats-grid">
    <Stat title="Current Status" className={STATUS_CLASS[monitor.currentStatus]}>{monitor.currentStatus}</Stat>
    <Stat title="Availability">{summary.availability}%</Stat>
    <Stat title="Downtime">{summary.totalChecks > 0 ? (100 - summary.availability).toFixed(2) : 0}%</Stat>
    <Stat title="Last Response">{monitor.lastResponseTimeMs === null ? 'N/A' : `${monitor.lastResponseTimeMs} ms`}</Stat>
    <Stat title="Tracked Up Time">{formatDuration(summary.upDurationMs)}</Stat>
    <Stat title="Tracked Down Time">{formatDuration(summary.downDurationMs)}</Stat>
    <Stat title="Current State For">
      {monitor.currentStatusSinceAt
        ? formatDuration(Date.now() - new Date(monitor.currentStatusSinceAt).getTime())
        : 'N/A'}
    </Stat>
  </section>
);

export default MonitorStats;
