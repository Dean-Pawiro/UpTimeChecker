import { useCallback, useEffect, useState } from 'react';
import { listShares } from '../api/monitors';

// Who has access to a monitor. Stays empty for people who may not see that.
export function useMonitorShares(monitorId, canManageShares) {
  const [access, setAccess] = useState({ owner: null, shares: [] });
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    if (!canManageShares) return;
    try {
      setAccess(await listShares(monitorId));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [monitorId, canManageShares]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...access, error, reload };
}
