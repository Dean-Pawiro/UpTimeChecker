import React, { useEffect, useState } from 'react';
import { getSetupStatus } from '../api/auth';
import AppVersion from '../components/AppVersion';
import Brand from '../components/Brand';
import PasswordField from '../components/PasswordField';
import ErrorMessage from '../components/ui/ErrorMessage';
import TextField from '../components/ui/TextField';
import { useAuth } from '../context/AuthContext';

const LoginCard = ({ title, children }) => {
  useEffect(() => {
    document.title = `${title} - UpTimeChecker`;
  }, [title]);

  return (
    <main className="login">
      <div className="login-card">
        <p className="brand"><Brand /></p>
        <h1>{title}</h1>
        {children}
        <AppVersion />
      </div>
    </main>
  );
};

const Register = ({ onShowLogin }) => {
  const { register, loading } = useAuth();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');

  const field = (name) => ({
    id: name,
    value: values[name],
    onChange: (e) => setValues({ ...values, [name]: e.target.value }),
    disabled: loading,
    required: true,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (values.password !== values.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    const result = await register(values.email, values.password, values.name);
    if (!result.success) setError(result.error);
  };

  return (
    <LoginCard title="Create the first admin">
      <form className="form" onSubmit={handleSubmit}>
        <TextField {...field('name')} label="Name" autoComplete="name" />
        <TextField {...field('email')} label="Email" type="email" autoComplete="username" />
        <PasswordField {...field('password')} label="Password (at least 10 characters)" autoComplete="new-password" />
        <PasswordField {...field('confirmPassword')} label="Confirm password" autoComplete="new-password" />
        <ErrorMessage message={error} />
        <button type="submit" disabled={loading} className="btn primary">
          {loading ? 'Creating...' : 'Create admin'}
        </button>
      </form>
      <p className="login-switch">
        Already have an account? <button type="button" onClick={onShowLogin} className="link-btn">Log in here</button>
      </p>
    </LoginCard>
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
    <LoginCard title="Log in">
      <form className="form" onSubmit={handleSubmit}>
        <TextField id="email" label="Email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} disabled={loading} required />
        <PasswordField id="password" label="Password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={loading} />
        <ErrorMessage message={error} />
        <button type="submit" disabled={loading} className="btn primary">
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>
      {needsSetup && (
        <p className="login-switch">
          No accounts yet. <button type="button" onClick={() => setShowRegister(true)} className="link-btn">Create the first admin</button>
        </p>
      )}
    </LoginCard>
  );
};
