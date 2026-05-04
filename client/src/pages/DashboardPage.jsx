/**
 * src/pages/DashboardPage.jsx
 *
 * Main workspace. Shows summary stats, filter controls,
 * and a list of workflow requests scoped to the user's role.
 */
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getAllRequests } from '../api/requestApi';
import RequestCard from '../components/RequestCard';
import './DashboardPage.css';

const STATUSES  = ['', 'Pending', 'In Review', 'Approved', 'Rejected', 'Archived'];
const STAGES    = ['', 'Request', 'Review', 'Approve', 'Archive'];
const PRIORITIES = ['', 'Low', 'Medium', 'High', 'Critical'];

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [requests,   setRequests]   = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [pagination, setPagination] = useState({});

  const [filters, setFilters] = useState({ status: '', stage: '', priority: '' });
  const [page,    setPage]    = useState(1);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12 };
      if (filters.status)   params.status   = filters.status;
      if (filters.stage)    params.stage    = filters.stage;
      if (filters.priority) params.priority = filters.priority;

      const { data } = await getAllRequests(params);
      setRequests(data.data);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load requests.');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  const handleFilterChange = (e) => {
    setFilters((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setPage(1);
  };

  // Count summary stats
  const counts = requests.reduce((acc, r) => {
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <main className="page fade-in">
      {/* ── Header ── */}
      <div className="dash-header">
        <div>
          <h1 className="dash-title">Dashboard</h1>
          <p className="text-secondary">
            Welcome back, <strong>{user.name}</strong> ·{' '}
            <span className="text-muted">{user.role}</span>
          </p>
        </div>
        {(user.role === 'Requester' || user.role === 'Admin') && (
          <button
            id="create-request-btn"
            className="btn btn-primary"
            onClick={() => navigate('/requests/new')}
          >
            + New Request
          </button>
        )}
      </div>

      {/* ── Stat Cards ── */}
      <div className="dash-stats">
        {[
          { label: 'Pending',   value: counts['Pending']   || 0, cls: 'stat-pending' },
          { label: 'In Review', value: counts['In Review'] || 0, cls: 'stat-review'  },
          { label: 'Approved',  value: counts['Approved']  || 0, cls: 'stat-approved'},
          { label: 'Rejected',  value: counts['Rejected']  || 0, cls: 'stat-rejected'},
        ].map(({ label, value, cls }) => (
          <div key={label} className={`stat-card ${cls}`}>
            <span className="stat-value">{value}</span>
            <span className="stat-label">{label}</span>
          </div>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="dash-filters">
        <select
          id="filter-status"
          name="status"
          className="form-select filter-select"
          value={filters.status}
          onChange={handleFilterChange}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s || 'All Statuses'}</option>
          ))}
        </select>

        <select
          id="filter-stage"
          name="stage"
          className="form-select filter-select"
          value={filters.stage}
          onChange={handleFilterChange}
        >
          {STAGES.map((s) => (
            <option key={s} value={s}>{s || 'All Stages'}</option>
          ))}
        </select>

        <select
          id="filter-priority"
          name="priority"
          className="form-select filter-select"
          value={filters.priority}
          onChange={handleFilterChange}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p || 'All Priorities'}</option>
          ))}
        </select>

        <button
          className="btn btn-ghost btn-sm"
          onClick={() => { setFilters({ status: '', stage: '', priority: '' }); setPage(1); }}
        >
          Clear
        </button>
      </div>

      {/* ── Content ── */}
      {loading ? (
        <div className="spinner-wrap"><div className="spinner" /></div>
      ) : error ? (
        <div className="alert alert-error">{error}</div>
      ) : requests.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <p>No requests found.</p>
          {user.role === 'Requester' && (
            <button className="btn btn-primary" style={{ marginTop: '16px' }}
              onClick={() => navigate('/requests/new')}>
              Create your first request
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="dash-grid">
            {requests.map((r) => (
              <RequestCard key={r._id} request={r} />
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="dash-pagination">
              <button
                className="btn btn-ghost btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                ← Previous
              </button>
              <span className="text-muted">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                className="btn btn-ghost btn-sm"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
