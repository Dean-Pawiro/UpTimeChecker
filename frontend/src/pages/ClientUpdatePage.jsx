import React, { useRef, useState } from 'react';
import { sendTestUpdate, sendUpdate } from '../api/clientUpdates';
import AttachmentPicker from '../components/client/AttachmentPicker';
import UpdateFields from '../components/client/UpdateFields';
import UpdateHistory from '../components/client/UpdateHistory';
import UpdatePreview from '../components/client/UpdatePreview';
import PageLayout from '../components/PageLayout';
import { useClientUpdate } from '../hooks/useClientUpdate';
import { clientLabel } from '../utils/clients';
import { monthLabel } from '../utils/months';

const ALREADY_SENT = 409;

// Sends the monthly website update to one client.
const ClientUpdatePage = ({ clientId, onNavigate }) => {
  const { client, values, change, ssl, updates, reloadUpdates, error: loadError } = useClientUpdate(clientId);
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);
  // What happened last: { type: 'ok' | 'error', text, warning, canSendAgain }.
  const [result, setResult] = useState(null);
  const form = useRef(null);

  const getUpdate = () => {
    const { includeUptime, ...update } = values;
    return { ...update, uptime: includeUptime ? update.uptime : '' };
  };

  const run = async (send) => {
    if (!form.current.reportValidity()) return;
    setResult(null);
    setSending(true);
    try {
      const { message, warning } = await send();
      setResult({ type: 'ok', text: message, warning });
    } catch (err) {
      setResult({ type: 'error', text: err.message, canSendAgain: err.status === ALREADY_SENT });
    }
    setSending(false);
    // The result above matters more than a history that could not be refreshed.
    reloadUpdates().catch(() => {});
  };

  const handleTest = () => run(() => sendTestUpdate(clientId, getUpdate(), files));
  const handleSend = (sendAgain) => run(() => sendUpdate(clientId, { ...getUpdate(), sendAgain }, files));
  const handleChange = (name, value) => {
    setResult(null);
    change(name, value);
  };

  const sentThisMonth = values && updates.some((update) => update.month === values.month && update.status === 'SENT');

  return (
    <PageLayout
      current="clients"
      onNavigate={onNavigate}
      title="Monthly Update"
      subtitle={client ? clientLabel(client) : 'Loading...'}
      actions={<button type="button" className="btn" onClick={() => onNavigate('clients')}>Back to clients</button>}
    >
      {loadError && <div className="alert error">{loadError}</div>}

      {values && (
        <div className="update-columns">
          <section className="panel">
            <h2>Email</h2>
            {sentThisMonth && !result && (
              <div className="alert warning">This client already got the update for {monthLabel(values.month)}.</div>
            )}
            <form ref={form} className="monitor-form" onSubmit={(e) => { e.preventDefault(); handleSend(false); }}>
              <UpdateFields values={values} onChange={handleChange} ssl={ssl} />
              <AttachmentPicker files={files} onChange={setFiles} />

              {result && (
                <div className={`alert ${result.type === 'ok' ? 'success' : 'error'}`} role="status">
                  <p>{result.text}</p>
                  {result.warning && <p>{result.warning}</p>}
                </div>
              )}
              <div className="monitor-actions">
                {result?.canSendAgain
                  ? <button type="button" className="btn danger" onClick={() => handleSend(true)} disabled={sending}>Send it again anyway</button>
                  : <button type="submit" className="btn primary" disabled={sending}>{sending ? 'Sending...' : 'Send to client'}</button>}
                <button type="button" className="btn" onClick={handleTest} disabled={sending}>Send test to me</button>
              </div>
            </form>
          </section>
          <UpdatePreview clientId={clientId} update={{ ...getUpdate(), hasAttachments: files.length > 0 }} />
        </div>
      )}

      {values && <UpdateHistory updates={updates} />}
    </PageLayout>
  );
};

export default ClientUpdatePage;
