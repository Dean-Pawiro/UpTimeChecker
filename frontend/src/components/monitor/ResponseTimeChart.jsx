import React, { useMemo } from 'react';

const DAY_MS = 24 * 60 * 60 * 1000;
const WIDTH = 1000;
const HEIGHT = 240;
const PAD = { left: 58, right: 14, top: 14, bottom: 24 };

const lastDayWithTimes = (logs) => {
  const since = Date.now() - DAY_MS;
  return logs
    .filter((log) => log.responseTimeMs !== null && new Date(log.checkedAt).getTime() >= since)
    .sort((a, b) => new Date(a.checkedAt) - new Date(b.checkedAt));
};

const buildChart = (times) => {
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const maxScale = Math.max(50, Math.ceil(Math.max(...times) / 50) * 50);
  const yFor = (value) => PAD.top + (1 - value / maxScale) * plotHeight;

  return {
    points: times.map((value, index) => ({
      value,
      x: PAD.left + (times.length === 1 ? 0.5 : index / (times.length - 1)) * plotWidth,
      y: yFor(value),
    })),
    ticks: [1, 0.75, 0.5, 0.25, 0].map((ratio) => ({
      value: Math.round(maxScale * ratio),
      y: yFor(maxScale * ratio),
    })),
  };
};

const Chart = ({ times }) => {
  const { points, ticks } = buildChart(times);
  const labelEvery = Math.max(1, Math.floor(points.length / 8));
  return (
    <div className="response-graph-wrap">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className="response-graph" preserveAspectRatio="none">
        {ticks.map((tick) => (
          <g key={tick.value}>
            <line x1={PAD.left} y1={tick.y} x2={WIDTH - PAD.right} y2={tick.y} className="response-grid-line" />
            <text x={6} y={tick.y + 4} className="response-axis-label">{tick.value}ms</text>
          </g>
        ))}
        <polyline points={points.map((point) => `${point.x},${point.y}`).join(' ')} className="response-line" />
        {points.map((point, index) => (
          <g key={index}>
            <circle cx={point.x} cy={point.y} r={2.8} className="response-point" />
            {index % labelEvery === 0 && (
              <text x={point.x} y={point.y - 8} className="response-point-label">{point.value}</text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
};

const ResponseTimeChart = ({ logs }) => {
  const times = useMemo(() => lastDayWithTimes(logs).map((log) => log.responseTimeMs), [logs]);
  const stats = times.length > 0
    ? [
        ['Average', Math.round(times.reduce((sum, value) => sum + value, 0) / times.length)],
        ['Minimum', Math.min(...times)],
        ['Maximum', Math.max(...times)],
      ]
    : [['Average', null], ['Minimum', null], ['Maximum', null]];

  return (
    <section className="panel">
      <div className="panel-head split">
        <h2>Response Time (Last 24h)</h2>
      </div>
      {times.length === 0
        ? <div className="graph-empty">No response time data yet for this period.</div>
        : <Chart times={times} />}
      <div className="response-stats-grid">
        {stats.map(([label, value]) => (
          <div className="response-stat-item" key={label}>
            <p className="response-stat-value">{value === null ? 'N/A' : `${value} ms`}</p>
            <p className="subtext">{label}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default ResponseTimeChart;
