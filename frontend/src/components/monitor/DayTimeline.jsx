import React, { useState } from 'react';
import { getMonitorLogs } from '../../api/monitors';
import { useArrowKeys } from '../../hooks/useArrowKeys';
import LogsModal from './LogsModal';
import StatusLegend from './StatusLegend';

const BAR_CLASS = { UP: 'up', DOWN: 'down' };

// Bars run from 24 hours ago to now, half an hour each.
const describeBar = (index, count) => {
  const from = (count - index) / 2;
  return `${from}h to ${from - 0.5}h ago`;
};

const DayTimeline = ({ monitorId, bars }) => {
  const [selected, setSelected] = useState(null);
  const getArrowProps = useArrowKeys(bars.length);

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
      <h2>Last 24 hours</h2>
      <p className="subtext">Choose a bar to see its checks.</p>
      <div className="bars large" role="group" aria-label="Status per half hour. Use the arrow keys to move.">
        {bars.map((status, index) => (
          <button
            {...getArrowProps(index)}
            key={index}
            type="button"
            className={`bar ${BAR_CLASS[status] || ''}`}
            title={`${describeBar(index, bars.length)}: ${status || 'no checks'}`}
            aria-label={`${describeBar(index, bars.length)}: ${status || 'no checks'}`}
            onClick={() => openBar(index)}
          />
        ))}
      </div>
      <p className="subtext bars-ends"><span>24 hours ago</span><span>Now</span></p>
      <StatusLegend />
      {selected && (
        <LogsModal
          title={`Checks ${describeBar(selected.index, bars.length)}`}
          logs={selected.logs}
          error={selected.error}
          onClose={() => setSelected(null)}
        />
      )}
    </section>
  );
};

export default DayTimeline;
