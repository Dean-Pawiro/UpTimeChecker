import React from 'react';

// An input with its label. Other props go to the input.
const TextField = ({ id, label, hint, ...inputProps }) => (
  <div className="form-row">
    <label htmlFor={id}>{label}</label>
    <input type="text" id={id} aria-describedby={hint ? `${id}-hint` : undefined} {...inputProps} />
    {hint && <p className="subtext" id={`${id}-hint`}>{hint}</p>}
  </div>
);

export default TextField;
