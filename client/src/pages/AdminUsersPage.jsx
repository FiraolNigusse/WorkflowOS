/**
 * src/pages/AdminUsersPage.jsx
 *
 * Admin-only view. Lists all registered users with controls
 * to change roles or deactivate accounts.
 */
import { useState, useEffect } from 'react';
import { getAllUsers, updateUserRole, deactivateUser } from '../api/userApi';
import './AdminUsersPage.css';

const ROLES = ['Requester', 'Reviewer', 'Approver', 'Admin'];

export default function AdminUsersPage() {
  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [saving,  setSaving]  = useState(null); // userId being acted on

  const fetchUsers = async () => {
    try {
      const { data } = await getAllUsers();
      setUsers(data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleRoleChange = async (userId, newRole) => {
    setSaving(userId);
    try {
      await updateUserRole(userId, newRole);
      setUsers((prev) =>
        prev.map((u) => u._id === userId ? { ...u, role: newRole } : u)
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update role.');
    } finally {
      setSaving(null);
    }
  };

  const handleDeactivate = async (userId) => {
    if (!window.confirm('Deactivate this user?')) return;
    setSaving(userId);
    try {
      await deactivateUser(userId);
      setUsers((prev) =>
        prev.map((u) => u._id === userId ? { ...u, isActive: false } : u)
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to deactivate user.');
    } finally {
      setSaving(null);
    }
  };

  const formatDate = (iso) =>
    new Date(iso).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    });

  return (
    <main className="page fade-in">
      <div className="dash-header">
        <div>
          <h1 className="dash-title">User Management</h1>
          <p className="text-secondary">{users.length} registered users</p>
        </div>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '20px' }}>{error}</div>}

      {loading ? (
        <div className="spinner-wrap"><div className="spinner" /></div>
      ) : (
        <div className="card">
          <table className="users-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id} className={!u.isActive ? 'row-inactive' : ''}>
                  <td className="td-name">{u.name}</td>
                  <td className="td-email text-secondary">{u.email}</td>
                  <td>
                    <select
                      id={`role-select-${u._id}`}
                      className="form-select role-select"
                      value={u.role}
                      disabled={!u.isActive || saving === u._id}
                      onChange={(e) => handleRoleChange(u._id, e.target.value)}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <span className={`badge ${u.isActive ? 'badge-approved' : 'badge-archived'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="text-muted">{formatDate(u.createdAt)}</td>
                  <td>
                    {u.isActive && (
                      <button
                        id={`deactivate-${u._id}`}
                        className="btn btn-danger btn-sm"
                        disabled={saving === u._id}
                        onClick={() => handleDeactivate(u._id)}
                      >
                        {saving === u._id ? '…' : 'Deactivate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
