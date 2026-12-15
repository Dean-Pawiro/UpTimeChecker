import React, { useState } from 'react';
import { getMonitorLogs } from '../../api/monitors';
import LogsModal from './LogsModal';

const BAR_CLASS = { UP: 'up', DOWN: 'down' };

// Bars run from 24 hours ago to now, half an hour each.
const describeBar = (index, count) => {
  const from = (count - index) / 2;
  return `${from}h to ${from - 0.5}h ago`;
};

const DayTimeline = ({ monitorId, bars }) => {
  const [selected, setSelected] = useState(null);

  const openBar = async (index) => {
    setSelected({ index });
    // Ignore the answer if another bar was opened, or this one closed, meanwhile.
    const update = (result) => setSelected((current) => (current?.index === index ? { index, ...result } : current));
    try {
      const { logs } = await getMonitorLogs(monitorId, { barBucketIndex: index });
      update({ logs });
    } catch (err) {
      update({ error: err.message });
    }
  };

  return (
    <section className="panel">
      <h2>Response Timeline (Last 24h)</h2>
      <div className="timeline-bars">
        {bars.map((status, index) => (
          <span
            key={index}
            className={`bar ${BAR_CLASS[status] || 'none'}`}
            style={{ cursor: 'pointer' }}
            title={`Show logs for ${describeBar(index, bars.length)}`}
            onClick={() => openBar(index)}
          />
        ))}
      </div>
      {selected && (
        <LogsModal
          title={`Logs for ${describeBar(selected.index, bars.length)}`}
          logs={selected.logs}
          error={selected.error}
          onClose={() => setSelected(null)}
        />
      )}
      <p className="subtext">Green = up, red = down</p>
    </section>
  );
};

export default DayTimeline;
