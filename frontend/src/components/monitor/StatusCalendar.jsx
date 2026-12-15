import React, { useMemo, useState } from 'react';
import { buildLastTwoMonths, logsOnDay } from '../../utils/statusCalendar';
import LogsModal from './LogsModal';

const formatDay = ({ year, month, day }) => (
  `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
);

const StatusCalendar = ({ logs }) => {
  const [selectedDay, setSelectedDay] = useState(null);
  const months = useMemo(() => buildLastTwoMonths(logs), [logs]);

  return (
    <section className="panel">
      <div className="panel-head split">
        <h2>Daily Status Calendar (Last + Current Month)</h2>
      </div>

      <div className="calendar-legend">
        <span><i className="legend-dot up" /> Up</span>
        <span><i className="legend-dot down" /> Down</span>
        <span><i className="legend-dot no-data" /> No data</span>
      </div>

      <div className="calendar-months-grid">
        {months.map((month) => (
          <div className="calendar-month-panel" key={month.label}>
            <p className="subtext calendar-month-title">{month.label}</p>
            <div className="calendar-grid">
              {Array.from({ length: month.leadingEmptyCells }, (_, i) => (
                <div key={`empty-${i}`} className="calendar-cell empty" />
              ))}
              {month.days.map((cell) => {
                const hasData = cell.status !== 'no-data';
                const isSelected = selectedDay && formatDay(selectedDay) === formatDay(cell);
                return (
                  <div
                    key={cell.day}
                    className={`calendar-cell ${cell.status}${isSelected ? ' selected' : ''}`}
                    title={`Day ${cell.day}: ${cell.status}`}
                    style={{ cursor: hasData ? 'pointer' : 'default' }}
                    onClick={hasData ? () => setSelectedDay(cell) : undefined}
                  >
                    {cell.day}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {selectedDay && (
        <LogsModal
          title={`Logs for ${formatDay(selectedDay)}`}
          logs={logsOnDay(logs, selectedDay)}
          onClose={() => setSelectedDay(null)}
        />
      )}
    </section>
  );
};

export default StatusCalendar;
