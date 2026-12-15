import { useCallback, useEffect, useState } from 'react';
import { listMonitors } from '../api/monitors';

const REFRESH_MS = 60 * 1000;

// Every monitor this user can see, or null while loading. Refreshed each minute.
export function useMonitors() {
  const [monitors, setMonitors] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setMonitors(await listMonitors());
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    reload();
    const timer = setInterval(reload, REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload]);

  return { monitors, error, reload };
}
