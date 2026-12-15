import { useCallback, useEffect, useState } from 'react';
import { listClients } from '../api/clients';
import { clientLabel } from '../utils/clients';

const byLabel = (a, b) => clientLabel(a).localeCompare(clientLabel(b));

// Every client this user can see, or null while loading.
export function useClients() {
  const [clients, setClients] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setClients((await listClients()).sort(byLabel));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { clients, error, reload };
}
