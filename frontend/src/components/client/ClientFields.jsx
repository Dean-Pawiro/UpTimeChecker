import React from 'react';
import { LANGUAGE_OPTIONS } from '../../utils/clients';
import SelectField from '../ui/SelectField';
import TextField from '../ui/TextField';

// The inputs for a client's details. `onChange` gets the whole updated client.
const ClientFields = ({ client, onChange }) => {
  const field = (name) => ({
    name,
    value: client[name],
    onChange: (e) => onChange({ ...client, [name]: e.target.value }),
  });

  return (
    <>
      <TextField {...field('name')} id="clientName" label="Contact name" placeholder="Simon" maxLength={255} required />
      <TextField {...field('email')} id="clientEmail" label="Contact email" type="email" placeholder="client@example.com" maxLength={255} required />
      <TextField {...field('website')} id="clientWebsite" label="Website or company (optional)" placeholder="Bit Dynamics" maxLength={255} />
      <TextField {...field('cc')} id="clientCc" label="CC emails (optional, separated by commas)" type="email" multiple placeholder="info@example.com, boss@example.com" />
      <SelectField {...field('language')} id="clientLanguage" label="Email language" options={LANGUAGE_OPTIONS} />
    </>
  );
};

export default ClientFields;
