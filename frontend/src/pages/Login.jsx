import React, { useEffect, useState } from 'react';
import { getSetupStatus } from '../api/auth';
import AppVersion from '../components/AppVersion';
import PasswordField from '../components/PasswordField';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

const AuthCard = ({ title, children }) => (
  <div className="auth-container">
    <div className="auth-card">
      <h1>UpTime Checker</h1>
      <h2>{title}</h2>
      {children}
      <AppVersion />
    </div>
  </div>
);

const TextField = ({ id, label, onChange, ...inputProps }) => (
  <div className="form-group">
    <label htmlFor={id}>{label}</label>
    <input {...inputProps} id={id} onChange={(e) => onChange(e.target.value)} required />
  </div>
);

const Register = ({ onShowLogin }) => {
  const { register, loading } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    const result = await register(email, password, name);
    if (!result.success) setError(result.error);
  };

  return (
    <AuthCard title="Register">
      <form onSubmit={handleSubmit}>
        <TextField id="name" label="Name" type="text" value={name} onChange={setName} disabled={loading} />
        <TextField id="email" label="Email" type="email" value={email} onChange={setEmail} disabled={loading} />
        <PasswordField id="password" label="Password" value={password} onChange={setPassword} disabled={loading} />
        <PasswordField id="confirmPassword" label="Confirm Password" value={confirmPassword} onChange={setConfirmPassword} disabled={loading} />
        {error && <div className="error-message">{error}</div>}
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Registering...' : 'Register'}
        </button>
      </form>
      <p className="auth-link">
        Already have an account?
        <button type="button" onClick={onShowLogin} className="link-button">Login here</button>
      </p>
    </AuthCard>
  );
};

export const Login = () => {
  const { login, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [showRegister, setShowRegister] = useState(false);

  // Only a new install without any account offers registration.
  useEffect(() => {
    getSetupStatus()
      .then((data) => setNeedsSetup(Boolean(data?.needsSetup)))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const result = await login(email, password);
    if (!result.success) setError(result.error);
  };

  if (showRegister) {
    return <Register onShowLogin={() => setShowRegister(false)} />;
  }

  return (
    <AuthCard title="Login">
      <form onSubmit={handleSubmit}>
        <TextField id="email" label="Email" type="email" value={email} onChange={setEmail} disabled={loading} />
        <PasswordField id="password" label="Password" value={password} onChange={setPassword} disabled={loading} />
        {error && <div className="error-message">{error}</div>}
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
      {needsSetup && (
        <p className="auth-link">
          No accounts yet.
          <button type="button" onClick={() => setShowRegister(true)} className="link-button">
            Create the first admin
          </button>
        </p>
      )}
    </AuthCard>
  );
};
