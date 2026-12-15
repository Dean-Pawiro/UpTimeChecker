import React, { useMemo, useState } from 'react';
import { useArrowKeys } from '../../hooks/useArrowKeys';
import { buildLastTwoMonths, logsOnDay } from '../../utils/statusCalendar';
import LogsModal from './LogsModal';

const STATUS_TEXT = { up: 'Up', down: 'Down' };

const formatDay = ({ year, month, day }) => (
  `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
);

const Month = ({ month, onSelect }) => {
  const withChecks = month.days.filter((cell) => STATUS_TEXT[cell.status]);
  const getArrowProps = useArrowKeys(withChecks.length);
  return (
    <div className="month">
      <h3>{month.label}</h3>
      <div className="days" role="group" aria-label={`${month.label}. Use the arrow keys to move between days.`}>
        {month.days.map((cell) => {
          // The first day starts under its own day of the week.
          const style = cell.day === 1 ? { gridColumnStart: month.leadingEmptyCells + 1 } : undefined;
          const text = STATUS_TEXT[cell.status];
          if (!text) return <div key={cell.day} className="day" style={style} title="No checks">{cell.day}</div>;
          return (
            <button
              {...getArrowProps(withChecks.indexOf(cell))}
              key={cell.day}
              type="button"
              className={`day ${cell.status}`}
              style={style}
              aria-label={`${formatDay(cell)}: ${text}`}
              onClick={() => onSelect(cell)}
            >
              {cell.day}
              <small>{text}</small>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const StatusCalendar = ({ logs }) => {
  const [selectedDay, setSelectedDay] = useState(null);
  const months = useMemo(() => buildLastTwoMonths(logs), [logs]);

  return (
    <section className="panel">
      <h2>Status per day</h2>
      <p className="subtext">A day is Down if any check failed. Only days in the period chosen under Checks are filled in.</p>
      <div className="months">
        {months.map((month) => <Month key={month.label} month={month} onSelect={setSelectedDay} />)}
      </div>
      {selectedDay && (
        <LogsModal
          title={`Checks on ${formatDay(selectedDay)}`}
          logs={logsOnDay(logs, selectedDay)}
          onClose={() => setSelectedDay(null)}
        />
      )}
    </section>
  );
};

export default StatusCalendar;
