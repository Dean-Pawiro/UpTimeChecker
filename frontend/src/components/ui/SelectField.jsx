import React from 'react';

// A list with its label. `options` is a list of [value, label].
const SelectField = ({ id, label, options, ...selectProps }) => (
  <div className="form-row">
    <label htmlFor={id}>{label}</label>
    <select id={id} {...selectProps}>
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  </div>
);

export default SelectField;
