import { useCallback, useEffect, useState } from 'react';
import { getClient } from '../api/clients';
import { getMonthUptime, getSslExpiry, getUpdates } from '../api/clientUpdates';
import { lastMonth } from '../utils/months';

const NO_SSL = { host: null, expiry: null };
const NO_REPORT = { uptime: null, outages: null };

/**
 * The monthly update of one client. `values` holds what the form shows: the
 * suggestion for each field until the user changes it. So a field that was not
 * touched follows the chosen language and month.
 */
export function useClientUpdate(clientId) {
  const [client, setClient] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [defaults, setDefaults] = useState(null);
  // null while the certificate is being read.
  const [ssl, setSsl] = useState(null);
  // { uptime, outages } of the month. null while loading.
  const [report, setReport] = useState(null);
  const [edits, setEdits] = useState({});
  const [error, setError] = useState('');

  const language = edits.language ?? client?.language;
  const month = edits.month ?? lastMonth();

  const reloadUpdates = useCallback(async () => {
    const data = await getUpdates(clientId);
    setUpdates(data.updates);
    setDefaults(data.defaults);
  }, [clientId]);

  useEffect(() => {
    let isCurrent = true;
    Promise.all([getClient(clientId), reloadUpdates()])
      .then(([data]) => { if (isCurrent) setClient(data); })
      .catch((err) => { if (isCurrent) setError(err.message); });
    getSslExpiry(clientId)
      .catch(() => NO_SSL)
      .then((data) => { if (isCurrent) setSsl(data); });
    return () => { isCurrent = false; };
  }, [clientId, reloadUpdates]);

  useEffect(() => {
    let isCurrent = true;
    setReport(null);
    getMonthUptime(clientId, month)
      .catch(() => NO_REPORT)
      .then((data) => { if (isCurrent) setReport(data); });
    return () => { isCurrent = false; };
  }, [clientId, month]);

  const change = (name, value) => setEdits((current) => ({ ...current, [name]: value }));

  const values = client && defaults && {
    to: client.email,
    cc: client.cc ?? '',
    greetingName: client.name,
    language,
    month,
    visitors: '',
    sslExpiry: ssl?.expiry?.[language] ?? '',
    hours: '1',
    securityOk: true,
    backupOk: true,
    updatesOk: true,
    uptime: report?.uptime?.[language] ?? '',
    outages: report?.outages?.[language] ?? '',
    includeUptime: false,
    ...defaults[language],
    ...edits,
  };

  return { client, values, change, ssl, report, updates, reloadUpdates, error };
}
