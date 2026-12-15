const isSameDay = (date, year, month, day) => (
  date.getFullYear() === year && date.getMonth() === month && date.getDate() === day
);

export const logsOnDay = (logs, { year, month, day }) => (
  logs.filter((log) => isSameDay(new Date(log.checkedAt), year, month, day))
);

// One month of day cells. A day is "down" if any check failed.
export const buildMonth = (logs, year, month) => {
  const statusByDay = new Map();
  logs.forEach((log) => {
    const checked = new Date(log.checkedAt);
    if (checked.getFullYear() !== year || checked.getMonth() !== month) return;
    const day = checked.getDate();
    if (log.status === 'DOWN') statusByDay.set(day, 'down');
    else if (!statusByDay.has(day)) statusByDay.set(day, 'up');
  });

  const firstDay = new Date(year, month, 1);
  const dayCount = new Date(year, month + 1, 0).getDate();
  return {
    label: firstDay.toLocaleString('en-US', { month: 'long', year: 'numeric' }),
    leadingEmptyCells: firstDay.getDay(),
    days: Array.from({ length: dayCount }, (_, i) => ({
      year,
      month,
      day: i + 1,
      status: statusByDay.get(i + 1) || 'no-data',
    })),
  };
};

export const buildLastTwoMonths = (logs, today = new Date()) => {
  const previous = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  return [
    buildMonth(logs, previous.getFullYear(), previous.getMonth()),
    buildMonth(logs, today.getFullYear(), today.getMonth()),
  ];
};
