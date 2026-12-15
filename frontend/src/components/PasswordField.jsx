import React, { useState } from 'react';

const TOGGLE_STYLE = {
  position: 'absolute',
  right: 8,
  top: '50%',
  transform: 'translateY(-50%)',
  background: 'none',
  border: 'none',
  color: '#9db4dc',
  cursor: 'pointer',
  fontSize: 14,
  padding: 0,
};

const PasswordField = ({ id, label, value, onChange, ...inputProps }) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="form-group">
      <label htmlFor={id}>{label}</label>
      <div style={{ position: 'relative' }}>
        <input
          {...inputProps}
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          style={{ paddingRight: 40 }}
        />
        <button
          type="button"
          tabIndex={-1}
          className="view-hide-btn"
          style={TOGGLE_STYLE}
          onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
    </div>
  );
};

export default PasswordField;
