import React, { useCallback, useEffect, useState } from 'react';
import { getEmailSettings, saveEmailSettings, sendTestEmail } from '../api/settings';
import PageLayout from '../components/PageLayout';
import { Badge } from '../components/StatusBadge';
import DetailList from '../components/ui/DetailList';
import ErrorMessage from '../components/ui/ErrorMessage';
import Loading from '../components/ui/Loading';
import TextField from '../components/ui/TextField';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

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
    <div className="panel-head">
      <h2>In use now</h2>
      <Badge tone={settings.notificationsEnabled ? 'up' : 'unknown'}>
        Alert emails {settings.notificationsEnabled ? 'on' : 'off'}
      </Badge>
    </div>
    <DetailList
      items={[
        ['From', describeSender(settings)],
        ['Reply-To', settings.replyTo || 'Same as From'],
        ['Mail server', settings.smtpHost ? `${settings.smtpHost}:${settings.smtpPort}` : 'Not set'],
      ]}
    />
  </section>
);

const TestEmail = () => {
  const { user } = useAuth();
  const showToast = useToast();
  const [recipient, setRecipient] = useState(user.email);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      showToast((await sendTestEmail(recipient)).message);
    } catch (err) {
      setError(err.message);
    }
    setSending(false);
  };

  return (
    <section className="panel">
      <div className="panel-head"><h2>Send a test email</h2></div>
      <form className="form" onSubmit={handleSubmit}>
        <TextField id="testRecipient" label="Send to" type="email" hint="Uses the saved settings." value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="you@example.com" />
        <ErrorMessage message={error} />
        <div className="actions">
          <button className="btn" type="submit" disabled={sending}>{sending ? 'Sending...' : 'Send test email'}</button>
        </div>
      </form>
    </section>
  );
};

const SettingsForm = ({ settings, onSaved }) => {
  const showToast = useToast();
  const [values, setValues] = useState(() => toFormValues(settings));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = ({ target }) => {
    setValues({ ...values, [target.name]: target.type === 'checkbox' ? target.checked : target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const saved = await saveEmailSettings({ ...values, smtpPort: Number(values.smtpPort) });
      setValues(toFormValues(saved));
      onSaved(saved);
      showToast('Settings saved');
    } catch (err) {
      setError(err.message);
    }
    setSaving(false);
  };

  const field = (name) => ({ id: name, name, value: values[name], onChange: handleChange });
  const checkbox = (name) => ({ name, type: 'checkbox', checked: values[name], onChange: handleChange });

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="field-group">
        <TextField {...field('fromName')} label="From name" placeholder="Bit Dynamics Support" maxLength={255} />
        <TextField {...field('smtpFrom')} label="From email" type="email" placeholder="mailer@example.com" />
        <TextField {...field('replyTo')} label="Reply-To email" type="email" hint="Leave empty to use the From email." />
      </div>
      <label className="check-row"><input {...checkbox('notificationsEnabled')} />Send emails when a website goes down or comes back up</label>
      <hr />
      <div className="field-group">
        <TextField {...field('smtpHost')} label="Mail server (SMTP)" placeholder="mail.example.com" />
        <TextField {...field('smtpPort')} label="Port" type="number" min="1" max="65535" />
        <TextField {...field('smtpUser')} label="Username" placeholder="mailer@example.com" autoComplete="off" />
        <TextField {...field('smtpPassword')} label="Password" type="password" autoComplete="new-password" hint={settings.hasPassword ? 'Saved. Leave empty to keep it.' : undefined} />
      </div>
      <label className="check-row"><input {...checkbox('smtpSecure')} />Use TLS/SSL from the start (usually with port 465)</label>
      <ErrorMessage message={error} />
      <div className="actions">
        <button className="btn primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save settings'}</button>
      </div>
    </form>
  );
};

const SettingsPage = () => {
  const [settings, setSettings] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setSettings(await getEmailSettings());
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <PageLayout title="Settings" subtitle="The mail server and alert emails">
      <ErrorMessage message={error} onRetry={load} />
      {!settings && !error && <Loading label="Loading settings..." />}
      {settings && (
        <>
          <ActiveSender settings={settings} />
          <section className="panel">
            <div className="panel-head"><h2>Email settings</h2></div>
            <SettingsForm settings={settings} onSaved={setSettings} />
          </section>
          <TestEmail />
        </>
      )}
    </PageLayout>
  );
};

export default SettingsPage;
