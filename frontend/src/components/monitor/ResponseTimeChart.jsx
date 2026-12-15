import React, { useMemo, useState } from 'react';
import Stat from '../Stat';

const DAY_MS = 24 * 60 * 60 * 1000;
// The size of the drawing itself. The browser stretches it to the space there is.
const SIZE = 100;
const GRID = [0, 0.5, 1];

const formatTime = (time) => new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

// The checks of the last 24 hours with a response time, oldest first.
const lastDayWithTimes = (logs) => {
  const since = Date.now() - DAY_MS;
  return logs
    .filter((log) => log.responseTimeMs !== null)
    .map((log) => ({ time: new Date(log.checkedAt).getTime(), value: log.responseTimeMs }))
    .filter(({ time }) => time >= since)
    .sort((a, b) => a.time - b.time);
};

const Chart = ({ checks, summary }) => {
  const [selected, setSelected] = useState(null);
  const start = checks[0].time;
  const end = checks.at(-1).time;
  const maxScale = Math.max(50, Math.ceil(Math.max(...checks.map(({ value }) => value)) / 50) * 50);
  const xFor = (time) => (end === start ? SIZE / 2 : ((time - start) / (end - start)) * SIZE);
  const yFor = (value) => (1 - value / maxScale) * SIZE;
  const shown = checks[Math.min(selected ?? Infinity, checks.length - 1)];

  const selectNearest = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * SIZE;
    const distances = checks.map(({ time }) => Math.abs(xFor(time) - x));
    setSelected(distances.indexOf(Math.min(...distances)));
  };

  const handleKeyDown = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setSelected((current) => Math.max(0, Math.min(checks.length - 1, (current ?? checks.length - 1) + step)));
  };

  const shownText = `${formatTime(shown.time)}: ${shown.value} ms`;
  return (
    <div className="chart">
      <p className="chart-value">{selected === null ? 'Latest check, ' : ''}{shownText}</p>
      <div className="chart-y">
        {[...GRID].reverse().map((ratio) => <span key={ratio}>{maxScale * ratio} ms</span>)}
      </div>
      <div
        className="chart-plot"
        role="slider"
        tabIndex={0}
        aria-label={`Response time. ${summary}. Use the left and right arrow keys to read each check.`}
        aria-valuemin={0}
        aria-valuemax={checks.length - 1}
        aria-valuenow={checks.indexOf(shown)}
        aria-valuetext={shownText}
        onPointerMove={selectNearest}
        onPointerDown={selectNearest}
        onPointerLeave={() => setSelected(null)}
        onBlur={() => setSelected(null)}
        onKeyDown={handleKeyDown}
      >
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} preserveAspectRatio="none" aria-hidden="true">
          {GRID.map((ratio) => <line key={ratio} x1={0} x2={SIZE} y1={ratio * SIZE} y2={ratio * SIZE} />)}
          {selected !== null && <line className="chart-cursor" x1={xFor(shown.time)} x2={xFor(shown.time)} y1={0} y2={SIZE} />}
          <polyline points={checks.map(({ time, value }) => `${xFor(time)},${yFor(value)}`).join(' ')} />
        </svg>
        <span className="chart-dot" style={{ left: `${xFor(shown.time)}%`, top: `${yFor(shown.value)}%` }} />
      </div>
      <div className="chart-x"><span>{formatTime(start)}</span><span>{formatTime(end)}</span></div>
    </div>
  );
};

const ResponseTimeChart = ({ logs }) => {
  const checks = useMemo(() => lastDayWithTimes(logs), [logs]);
  const times = checks.map(({ value }) => value);
  const figures = times.length > 0 && [
    ['Average', Math.round(times.reduce((sum, value) => sum + value, 0) / times.length)],
    ['Fastest', Math.min(...times)],
    ['Slowest', Math.max(...times)],
  ];

  return (
    <section className="panel">
      <div className="panel-head"><h2>Response time, last 24 hours</h2></div>
      {figures ? (
        <>
          <Chart checks={checks} summary={figures.map(([label, value]) => `${label} ${value} ms`).join(', ')} />
          <div className="stats">
            {figures.map(([label, value]) => <Stat key={label} title={label}>{value} ms</Stat>)}
          </div>
        </>
      ) : (
        <p className="empty">No response times in the last 24 hours.</p>
      )}
    </section>
  );
};

export default ResponseTimeChart;
