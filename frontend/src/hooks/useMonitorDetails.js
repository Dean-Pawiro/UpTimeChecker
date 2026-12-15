import { useCallback, useEffect, useState } from 'react';
import { clearMonitorLogs, getMonitorLogs } from '../api/monitors';
import { toDateInput } from '../utils/format';

const DAY_MS = 24 * 60 * 60 * 1000;

const lastWeek = () => ({
  fromDate: toDateInput(new Date(Date.now() - 7 * DAY_MS)),
  toDate: toDateInput(new Date()),
});

// Without dates: everything since the start of this month, and at least a day.
const toQuery = ({ fromDate, toDate }) => {
  if (fromDate || toDate) {
    return { ...(fromDate && { fromDate }), ...(toDate && { toDate }) };
  }
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  return { hours: Math.ceil((now - monthStart) / (60 * 60 * 1000)) + 24 };
};

// The monitor with its logs and statistics for the chosen period.
export function useMonitorDetails(monitorId) {
  const [details, setDetails] = useState(null);
  const [period, setPeriod] = useState(lastWeek);
  const [error, setError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    setError('');
    getMonitorLogs(monitorId, toQuery(period))
      .then((data) => { if (isCurrent) setDetails(data); })
      .catch((err) => { if (isCurrent) setError(err.message); });
    return () => { isCurrent = false; };
  }, [monitorId, period]);

  const clearLogs = async () => {
    try {
      await clearMonitorLogs(monitorId);
      setPeriod((current) => ({ ...current }));
    } catch (err) {
      setError(err.message);
    }
  };

  const setMonitor = useCallback((monitor) => {
    setDetails((current) => ({ ...current, monitor }));
  }, []);

  return { details, error, period, setPeriod, clearLogs, setMonitor };
}
