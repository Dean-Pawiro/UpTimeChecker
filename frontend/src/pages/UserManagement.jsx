import React, { useCallback, useEffect, useState } from 'react';
import { addUser, deleteUser, listUsers, updateUserRole } from '../api/auth';
import PageLayout from '../components/PageLayout';
import { useAuth } from '../context/AuthContext';

const PROTECTED_EMAIL = 'dean@bitdynamics.sr';
const EMPTY_USER = { name: '', email: '', password: '', role: 'user' };

const RoleOptions = () => (
  <>
    <option value="user">User</option>
    <option value="admin">Admin</option>
  </>
);

// `onAdd` resolves to true once the user was added.
const AddUserForm = ({ busy, onAdd }) => {
  const [values, setValues] = useState(EMPTY_USER);

  const handleChange = (e) => setValues({ ...values, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (await onAdd(values)) setValues(EMPTY_USER);
  };

  return (
    <form className="monitor-form" onSubmit={handleSubmit}>
      <div className="form-row">
        <label htmlFor="newUserName">Name</label>
        <input id="newUserName" name="name" type="text" value={values.name} onChange={handleChange} autoComplete="off" required />
      </div>
      <div className="form-row">
        <label htmlFor="newUserEmail">Email</label>
        <input id="newUserEmail" name="email" type="email" value={values.email} onChange={handleChange} autoComplete="off" required />
      </div>
      <div className="form-row">
        <label htmlFor="newUserPassword">Password (at least 10 characters)</label>
        <input id="newUserPassword" name="password" type="password" value={values.password} onChange={handleChange} autoComplete="new-password" minLength={10} required />
      </div>
      <div className="form-row">
        <label htmlFor="newUserRole">Role</label>
        <select id="newUserRole" name="role" value={values.role} onChange={handleChange}>
          <RoleOptions />
        </select>
      </div>
      <div className="monitor-actions">
        <button className="btn primary" type="submit" disabled={busy}>{busy ? 'Saving...' : 'Add User'}</button>
      </div>
    </form>
  );
};

const UserManagement = ({ onNavigate }) => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadUsers = useCallback(async () => {
    try {
      setUsers(await listUsers());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const run = async (action, successMessage) => {
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      await action();
      setSuccess(successMessage);
      await loadUsers();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = (newUser) => (
    run(() => addUser(newUser), 'User added. Give them their password yourself: no email is sent.')
  );

  const handleDelete = (user) => {
    if (window.confirm(`Are you sure you want to delete ${user.email}?`)) {
      run(() => deleteUser(user.id), 'User deleted successfully');
    }
  };

  return (
    <PageLayout
      current="users"
      onNavigate={onNavigate}
      title="User Management"
      subtitle="Manage platform users and admin access"
      className="user-management"
    >
      {error && <div className="alert error">{error}</div>}
      {success && <div className="alert success">{success}</div>}

      <section className="panel">
        <div className="panel-head">
          <h2>Add User</h2>
        </div>
        <AddUserForm busy={busy} onAdd={handleAdd} />
      </section>

      <div className="users-table-container panel">
        <table className="users-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr>
                <td colSpan="5" className="empty-message">No users found</td>
              </tr>
            )}
            {users.map((user) => (
              <tr key={user.id} className={user.id === currentUser.id ? 'current-user' : ''}>
                <td>{user.name}</td>
                <td>{user.email}</td>
                <td><span className={`role-badge role-${user.role}`}>{user.role}</span></td>
                <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                <td className="actions">
                  {user.email === PROTECTED_EMAIL ? (
                    <span className="protected-account">Protected Account</span>
                  ) : (
                    <>
                      <select
                        aria-label={`Role of ${user.email}`}
                        value={user.role}
                        onChange={(e) => run(() => updateUserRole(user.id, e.target.value), 'User role updated successfully')}
                        disabled={busy}
                        className="role-select"
                      >
                        <RoleOptions />
                      </select>
                      <button type="button" onClick={() => handleDelete(user)} disabled={busy} className="btn-delete">
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageLayout>
  );
};

export default UserManagement;
