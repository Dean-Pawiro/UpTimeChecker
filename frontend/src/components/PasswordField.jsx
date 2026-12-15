import React, { useState } from 'react';

const PasswordField = ({ id, label, ...inputProps }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="form-row">
      <label htmlFor={id}>{label}</label>
      <div className="password">
        <input {...inputProps} id={id} type={visible ? 'text' : 'password'} required />
        <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
    </div>
  );
};

export default PasswordField;
