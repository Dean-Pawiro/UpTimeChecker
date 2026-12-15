import React from 'react';
import { LANGUAGE_LABELS } from '../../utils/clients';

// The inputs for a client's details. `onChange` gets the whole updated client.
const ClientFields = ({ client, onChange }) => {
  const handleChange = (e) => onChange({ ...client, [e.target.name]: e.target.value });

  return (
    <>
      <div className="form-row">
        <label htmlFor="clientName">Contact name</label>
        <input id="clientName" name="name" type="text" value={client.name} onChange={handleChange} placeholder="Simon" maxLength={255} required />
      </div>
      <div className="form-row">
        <label htmlFor="clientEmail">Contact email</label>
        <input id="clientEmail" name="email" type="email" value={client.email} onChange={handleChange} placeholder="client@example.com" maxLength={255} required />
      </div>
      <div className="form-row">
        <label htmlFor="clientWebsite">Website or company (optional)</label>
        <input id="clientWebsite" name="website" type="text" value={client.website} onChange={handleChange} placeholder="Bit Dynamics" maxLength={255} />
      </div>
      <div className="form-row">
        <label htmlFor="clientCc">CC emails (optional, separated by commas)</label>
        <input id="clientCc" name="cc" type="email" multiple value={client.cc} onChange={handleChange} placeholder="info@example.com, boss@example.com" />
      </div>
      <div className="form-row">
        <label htmlFor="clientLanguage">Email language</label>
        <select id="clientLanguage" name="language" value={client.language} onChange={handleChange}>
          {Object.entries(LANGUAGE_LABELS).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select>
      </div>
    </>
  );
};

export default ClientFields;
