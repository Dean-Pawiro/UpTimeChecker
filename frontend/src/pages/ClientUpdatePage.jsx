import React, { useRef, useState } from 'react';
import { Link } from 'react-router';
import { sendTestUpdate, sendUpdate } from '../api/clientUpdates';
import AttachmentPicker from '../components/client/AttachmentPicker';
import UpdateFields from '../components/client/UpdateFields';
import UpdateHistory from '../components/client/UpdateHistory';
import UpdatePreview from '../components/client/UpdatePreview';
import PageLayout from '../components/PageLayout';
import ErrorMessage from '../components/ui/ErrorMessage';
import Loading from '../components/ui/Loading';
import { useClientUpdate } from '../hooks/useClientUpdate';
import { clientLabel } from '../utils/clients';
import { monthLabel } from '../utils/months';

const ALREADY_SENT = 409;

// Sends the monthly website update to one client.
const ClientUpdatePage = ({ id }) => {
  const { client, values, change, ssl, report, updates, reloadUpdates, error: loadError } = useClientUpdate(id);
  const [files, setFiles] = useState([]);
  const [sending, setSending] = useState(false);
  // What happened last: { type: 'ok' | 'error', text, warning, canSendAgain }.
  const [result, setResult] = useState(null);
  const form = useRef(null);

  const getUpdate = () => {
    const { includeUptime, ...update } = values;
    return includeUptime ? update : { ...update, uptime: '', outages: '' };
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

  const handleTest = () => run(() => sendTestUpdate(id, getUpdate(), files));
  const handleSend = (sendAgain) => run(() => sendUpdate(id, { ...getUpdate(), sendAgain }, files));
  const handleChange = (name, value) => {
    setResult(null);
    change(name, value);
  };

  const sentThisMonth = values && updates.some((update) => update.month === values.month && update.status === 'SENT');

  return (
    <PageLayout
      title="Monthly update"
      subtitle={client && clientLabel(client)}
      actions={<Link to="/clients" className="btn">All clients</Link>}
    >
      <ErrorMessage message={loadError} />
      {!values && !loadError && <Loading label="Loading client..." />}

      {values && (
        <div className="columns">
          <section className="panel">
            <div className="panel-head"><h2>Email</h2></div>
            {sentThisMonth && !result && (
              <div className="alert warning">This client already got the update for {monthLabel(values.month)}.</div>
            )}
            <form ref={form} className="form" onSubmit={(e) => { e.preventDefault(); handleSend(false); }}>
              <UpdateFields values={values} onChange={handleChange} ssl={ssl} report={report} />
              <AttachmentPicker files={files} onChange={setFiles} />

              {result && (
                <div className={`alert ${result.type === 'ok' ? 'success' : 'error'}`} role={result.type === 'ok' ? 'status' : 'alert'}>
                  <p>{result.text}</p>
                  {result.warning && <p>{result.warning}</p>}
                </div>
              )}
              <div className="actions">
                {result?.canSendAgain
                  ? <button type="button" className="btn danger" onClick={() => handleSend(true)} disabled={sending}>Send it again anyway</button>
                  : <button type="submit" className="btn primary" disabled={sending}>{sending ? 'Sending...' : 'Send to client'}</button>}
                <button type="button" className="btn" onClick={handleTest} disabled={sending}>Send test to me</button>
              </div>
            </form>
          </section>
          <UpdatePreview clientId={id} update={{ ...getUpdate(), hasAttachments: files.length > 0 }} />
        </div>
      )}

      {values && <UpdateHistory updates={updates} />}
    </PageLayout>
  );
};

export default ClientUpdatePage;
