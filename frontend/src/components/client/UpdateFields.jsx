import React from 'react';
import { LANGUAGE_OPTIONS } from '../../utils/clients';
import { monthLabel, recentMonths } from '../../utils/months';
import SelectField from '../ui/SelectField';
import TextField from '../ui/TextField';

const TextArea = ({ id, label, ...textareaProps }) => (
  <div className="form-row">
    <label htmlFor={id}>{label}</label>
    <textarea id={id} rows={2} maxLength={2000} required {...textareaProps} />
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

const uptimeHint = (report) => {
  if (!report) return 'Reading the checks...';
  return report.uptime ? undefined : 'There are no checks for this month. Fill it in yourself, or untick the box.';
};

const UpdateFields = ({ values, onChange, ssl, report }) => {
  const field = (name) => ({ id: name, value: values[name], onChange: (e) => onChange(name, e.target.value) });
  const status = { values, onChange };
  return (
    <>
      <TextField {...field('to')} label="To" type="email" maxLength={255} required />
      <TextField {...field('cc')} label="CC (separated by commas)" type="email" multiple maxLength={2000} />
      <div className="field-group">
        <TextField {...field('greetingName')} label="Greeting name" maxLength={255} required />
        <SelectField {...field('language')} label="Language" options={LANGUAGE_OPTIONS} />
        <SelectField {...field('month')} label="Month" options={recentMonths().map((month) => [month, monthLabel(month, values.language)])} />
        <TextField {...field('visitors')} label="Visitors" maxLength={50} placeholder="1.234" required />
        <TextField {...field('sslExpiry')} label="SSL expiry date" hint={sslHint(ssl)} maxLength={50} required />
        <TextField {...field('hours')} label="Time spent (hours)" type="number" min="0" max="1000" step="0.25" required />
      </div>
      <TextArea {...field('changes')} label="Changes this month" />
      <TextArea {...field('recommendation')} label="Recommendation" />
      <StatusField name="security" label="Security" {...status} />
      <StatusField name="backup" label="Backup" {...status} />
      <StatusField name="updates" label="Updates" {...status} />
      <label className="check-row">
        <input type="checkbox" checked={values.includeUptime} onChange={(e) => onChange('includeUptime', e.target.checked)} />
        Add a row with the uptime and outages of this month
      </label>
      {values.includeUptime && (
        <div className="field-group">
          <TextField {...field('uptime')} label="Uptime this month" hint={uptimeHint(report)} maxLength={50} placeholder="99.9%" required />
          <TextField {...field('outages')} label="Outages (optional)" hint="Without short failures that sent no alert" maxLength={100} />
        </div>
      )}
    </>
  );
};

export default UpdateFields;
