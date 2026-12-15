import React, { useEffect, useState } from 'react';
import { getEmailSettings, saveEmailSettings, sendTestEmail } from '../api/settings';
import PageLayout from '../components/PageLayout';
import { useAuth } from '../context/AuthContext';

// The saved password is never sent to the browser, so that field starts empty.
const toFormValues = (settings) => ({
  smtpHost: settings.smtpHost || '',
  smtpPort: settings.smtpPort || 587,
  smtpUser: settings.smtpUser || '',
  smtpPassword: '',
  smtpFrom: settings.smtpFrom || '',
  fromName: settings.fromName || '',
  replyTo: settings.replyTo || '',
  smtpSecure: Boolean(settings.smtpSecure),
  notificationsEnabled: Boolean(settings.notificationsEnabled),
});

const describeSender = ({ fromName, smtpFrom }) => {
  const address = smtpFrom || 'not set';
  return fromName ? `${fromName} <${address}>` : address;
};

// What the server uses now, as opposed to unsaved edits in the form.
const ActiveSender = ({ settings }) => (
  <section className="panel">
    <div className="panel-head split">
      <h2>Active Sender</h2>
      <span className={`log-badge ${settings.notificationsEnabled ? 'up' : 'down'}`}>
        Notifications {settings.notificationsEnabled ? 'ON' : 'OFF'}
      </span>
    </div>
    <div className="log-meta-grid">
      <p className="subtext">From: {describeSender(settings)}</p>
      <p className="subtext">Reply-To: {settings.replyTo || 'same as From'}</p>
      <p className="subtext">Mail server: {settings.smtpHost ? `${settings.smtpHost}:${settings.smtpPort}` : 'not set'}</p>
    </div>
  </section>
);

const TextRow = ({ name, label, values, type = 'text', ...inputProps }) => (
  <div className="form-row">
    <label htmlFor={name}>{label}</label>
    <input id={name} name={name} type={type} value={values[name]} {...inputProps} />
  </div>
);

const CheckboxRow = ({ name, label, values, onChange }) => (
  <div className="form-row checkbox-row">
    <label>
      <input name={name} type="checkbox" checked={values[name]} onChange={onChange} />
      {label}
    </label>
  </div>
);

const SettingsPage = ({ onNavigate }) => {
  const { user } = useAuth();
  const [settings, setSettings] = useState(null);
  const [values, setValues] = useState(null);
  const [testRecipient, setTestRecipient] = useState(user.email);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const showSettings = (saved) => {
    setSettings(saved);
    setValues(toFormValues(saved));
  };

  useEffect(() => {
    getEmailSettings().then(showSettings).catch((err) => setError(err.message));
  }, []);

  const handleChange = ({ target }) => {
    setValues({ ...values, [target.name]: target.type === 'checkbox' ? target.checked : target.value });
  };

  const run = async (name, action) => {
    setBusy(name);
    setError('');
    setSuccess('');
    try {
      setSuccess(await action());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    run('save', async () => {
      showSettings(await saveEmailSettings({ ...values, smtpPort: Number(values.smtpPort) }));
      return 'Email settings saved successfully';
    });
  };

  const handleSendTest = () => run('test', async () => (await sendTestEmail(testRecipient)).message);

  const field = { values, onChange: handleChange };

  return (
    <PageLayout current="settings" onNavigate={onNavigate} title="Settings" subtitle="SMTP and notification configuration">
      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      {settings && <ActiveSender settings={settings} />}

      <section className="panel">
        <div className="panel-head">
          <h2>Email Notifications</h2>
        </div>

        {!values && !error && <p className="subtext">Loading settings...</p>}
        {values && (
          <form className="monitor-form" onSubmit={handleSubmit}>
            <TextRow {...field} name="smtpHost" label="SMTP Host" placeholder="mail.bitdynamics.sr" />
            <TextRow {...field} name="smtpPort" label="SMTP Port" type="number" min="1" max="65535" />
            <TextRow {...field} name="smtpUser" label="SMTP Username" placeholder="mailer@bitdynamics.sr" />
            <TextRow
              {...field}
              name="smtpPassword"
              label={`SMTP Password ${settings.hasPassword ? '(leave blank to keep existing)' : ''}`}
              type="password"
              autoComplete="new-password"
              placeholder={settings.hasPassword ? '********' : ''}
            />
            <TextRow {...field} name="smtpFrom" label="From Email" type="email" placeholder="mailer@bitdynamics.sr" />
            <TextRow {...field} name="fromName" label="From Name" placeholder="Bit Dynamics Support" maxLength={255} />
            <TextRow {...field} name="replyTo" label="Reply-To Email" type="email" placeholder="Leave empty to use the From email" />
            <CheckboxRow {...field} name="smtpSecure" label="Use TLS/SSL (secure)" />
            <CheckboxRow {...field} name="notificationsEnabled" label="Enable status change email notifications" />

            <div className="monitor-actions">
              <button className="btn primary" type="submit" disabled={busy === 'save'}>
                {busy === 'save' ? 'Saving...' : 'Save Settings'}
              </button>
            </div>

            <div className="panel-inline-divider" />

            <div className="form-row">
              <label htmlFor="testRecipient">Test Email Recipient</label>
              <input id="testRecipient" type="email" value={testRecipient} onChange={(e) => setTestRecipient(e.target.value)} placeholder="you@example.com" />
            </div>

            <div className="monitor-actions">
              <button className="btn ghost" type="button" onClick={handleSendTest} disabled={busy === 'test'}>
                {busy === 'test' ? 'Sending...' : 'Send Test Email'}
              </button>
            </div>
          </form>
        )}
      </section>
    </PageLayout>
  );
};

export default SettingsPage;
