import React, { useCallback, useEffect, useState } from 'react';
import { addUser, deleteUser, listUsers, updateUserRole } from '../api/auth';
import PageLayout from '../components/PageLayout';
import PasswordField from '../components/PasswordField';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import ErrorMessage from '../components/ui/ErrorMessage';
import Loading from '../components/ui/Loading';
import SelectField from '../components/ui/SelectField';
import TextField from '../components/ui/TextField';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';

const PROTECTED_EMAIL = 'dean@bitdynamics.sr';
const EMPTY_USER = { name: '', email: '', password: '', role: 'user' };
const ROLES = [['user', 'User'], ['admin', 'Admin']];

const AddUserForm = ({ onAdded, onCancel }) => {
  const [values, setValues] = useState(EMPTY_USER);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setValues({ ...values, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await addUser(values);
      onAdded(values);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const field = { onChange: handleChange, autoComplete: 'off', required: true };
  return (
    <form className="form" onSubmit={handleSubmit}>
      <TextField {...field} id="newUserName" name="name" label="Name" value={values.name} />
      <TextField {...field} id="newUserEmail" name="email" label="Email" type="email" value={values.email} />
      <PasswordField {...field} id="newUserPassword" name="password" label="Password (at least 10 characters)" value={values.password} autoComplete="new-password" minLength={10} />
      <SelectField id="newUserRole" name="role" label="Role" options={ROLES} value={values.role} onChange={handleChange} />
      <p className="subtext">Give them their password yourself: no email is sent</p>
      <ErrorMessage message={error} />
      <div className="actions">
        <button className="btn primary" type="submit" disabled={saving}>{saving ? 'Saving...' : 'Add user'}</button>
        <button className="btn" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
};

const UserRow = ({ user, isSelf, onRoleChange, onDelete }) => (
  <div className="row">
    <div className="row-main">
      <p className="row-title">{user.name}{isSelf && ' (you)'}</p>
      <p className="subtext">{user.email} • since {formatDate(user.createdAt)}</p>
    </div>
    {user.email === PROTECTED_EMAIL ? (
      <p className="subtext">{user.role === 'admin' ? 'Admin' : 'User'}, protected account</p>
    ) : (
      <div className="actions">
        <select className="input" aria-label={`Role of ${user.email}`} value={user.role} onChange={(e) => onRoleChange(e.target.value)}>
          {ROLES.map(([role, label]) => <option key={role} value={role}>{label}</option>)}
        </select>
        <button type="button" onClick={onDelete} className="btn danger">Delete</button>
      </div>
    )}
  </div>
);

const UserManagement = () => {
  const { user: currentUser } = useAuth();
  const showToast = useToast();
  const [users, setUsers] = useState(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    try {
      setUsers(await listUsers());
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleAdded = (user) => {
    setAdding(false);
    showToast(`${user.email} added`);
    loadUsers();
  };

  const handleRoleChange = async (user, role) => {
    try {
      await updateUserRole(user.id, role);
      showToast(`${user.email} is now ${role}`);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async () => {
    await deleteUser(deleting.id);
    showToast(`${deleting.email} deleted`);
    setDeleting(null);
    await loadUsers();
  };

  return (
    <PageLayout
      title="Users"
      subtitle="Who can log in"
      actions={!adding && <button type="button" className="btn primary" onClick={() => setAdding(true)}>Add user</button>}
    >
      <ErrorMessage message={error} onRetry={loadUsers} />

      {adding && (
        <section className="panel">
          <div className="panel-head"><h2>Add user</h2></div>
          <AddUserForm onAdded={handleAdded} onCancel={() => setAdding(false)} />
        </section>
      )}

      <section className="panel">
        <div className="panel-head"><h2>All users{users && ` (${users.length})`}</h2></div>
        {!users && !error && <Loading label="Loading users..." />}
        {users?.length === 0 && <p className="empty">No users found</p>}
        <div className="rows">
          {users?.map((user) => (
            <UserRow
              key={user.id}
              user={user}
              isSelf={user.id === currentUser.id}
              onRoleChange={(role) => handleRoleChange(user, role)}
              onDelete={() => setDeleting(user)}
            />
          ))}
        </div>
      </section>

      {deleting && (
        <ConfirmDialog title={`Delete ${deleting.name}?`} confirmLabel="Delete user" onConfirm={handleDelete} onClose={() => setDeleting(null)}>
          <p>{deleting.email} can no longer log in.</p>
        </ConfirmDialog>
      )}
    </PageLayout>
  );
};

export default UserManagement;
