import React from 'react';
import { LANGUAGE_LABELS } from '../../utils/clients';
import { monthLabel, recentMonths } from '../../utils/months';

const TextField = ({ name, label, values, onChange, ...input }) => (
  <div className="form-row">
    <label htmlFor={name}>{label}</label>
    <input id={name} type="text" maxLength={255} value={values[name]} onChange={(e) => onChange(name, e.target.value)} {...input} />
  </div>
);

const TextArea = ({ name, label, values, onChange }) => (
  <div className="form-row">
    <label htmlFor={name}>{label}</label>
    <textarea id={name} rows={2} maxLength={2000} value={values[name]} onChange={(e) => onChange(name, e.target.value)} required />
  </div>
);

// A row of the technical overview: OK or not, with a note.
const StatusField = ({ name, label, values, onChange }) => (
  <div className="form-row">
    <label htmlFor={`${name}Note`}>{label}</label>
    <div className="status-field">
      <select aria-label={`${label} status`} value={values[`${name}Ok`] ? 'ok' : 'attention'} onChange={(e) => onChange(`${name}Ok`, e.target.value === 'ok')}>
        <option value="ok">OK</option>
        <option value="attention">Needs attention</option>
      </select>
      <input id={`${name}Note`} type="text" maxLength={255} value={values[`${name}Note`]} onChange={(e) => onChange(`${name}Note`, e.target.value)} />
    </div>
  </div>
);

const sslHint = (ssl) => {
  if (!ssl) return 'Reading the certificate...';
  return ssl.host ? `Read from ${ssl.host}` : 'Could not be read from the website. Please fill it in.';
};

const UpdateFields = ({ values, onChange, ssl }) => {
  const field = { values, onChange };
  return (
    <>
      <TextField name="to" label="To" type="email" required {...field} />
      <TextField name="cc" label="CC (separated by commas)" type="email" multiple maxLength={2000} {...field} />
      <div className="field-pair">
        <TextField name="greetingName" label="Greeting name" required {...field} />
        <div className="form-row">
          <label htmlFor="language">Language</label>
          <select id="language" value={values.language} onChange={(e) => onChange('language', e.target.value)}>
            {Object.entries(LANGUAGE_LABELS).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select>
        </div>
        <div className="form-row">
          <label htmlFor="month">Month</label>
          <select id="month" value={values.month} onChange={(e) => onChange('month', e.target.value)}>
            {recentMonths().map((month) => <option key={month} value={month}>{monthLabel(month, values.language)}</option>)}
          </select>
        </div>
        <TextField name="visitors" label="Visitors" maxLength={50} placeholder="1.234" required {...field} />
        <div>
          <TextField name="sslExpiry" label="SSL expiry date" maxLength={50} required {...field} />
          <p className="monitor-meta">{sslHint(ssl)}</p>
        </div>
        <TextField name="hours" label="Time spent (hours)" type="number" min="0" max="1000" step="0.25" required {...field} />
      </div>
      <TextArea name="changes" label="Changes this month" {...field} />
      <TextArea name="recommendation" label="Recommendation" {...field} />
      <StatusField name="security" label="Security" {...field} />
      <StatusField name="backup" label="Backup" {...field} />
      <StatusField name="updates" label="Updates" {...field} />
      <div className="form-row checkbox-row">
        <label>
          <input type="checkbox" checked={values.includeUptime} onChange={(e) => onChange('includeUptime', e.target.checked)} />
          Add a row with the uptime of this month
        </label>
      </div>
      {values.includeUptime && (
        <TextField name="uptime" label="Uptime this month" maxLength={50} placeholder="99.9%" required {...field} />
      )}
    </>
  );
};

export default UpdateFields;
