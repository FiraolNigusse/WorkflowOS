/**
 * src/pages/RequestDetailPage.jsx
 *
 * Shows full request details, the workflow audit history,
 * and role-appropriate transition action buttons.
 */
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getRequestById, transitionRequest, deleteRequest } from '../api/requestApi';
import { StatusBadge, PriorityBadge } from '../components/StatusBadge';
import './RequestDetailPage.css';

// Which transitions to show per role & current status
const ACTIONS = {
  Reviewer: {
    'Pending'   : [{ label: 'Start Review', toStatus: 'In Review', cls: 'btn-primary' }],
  },
  Approver: {
    'In Review' : [
      { label: 'Approve', toStatus: 'Approved', cls: 'btn-primary' },
      { label: 'Reject',  toStatus: 'Rejected', cls: 'btn-danger'  },
    ],
  },
  Admin: {
    'Pending'   : [{ label: 'Start Review', toStatus: 'In Review', cls: 'btn-primary' }],
    'In Review' : [
      { label: 'Approve', toStatus: 'Approved', cls: 'btn-primary' },
      { label: 'Reject',  toStatus: 'Rejected', cls: 'btn-danger'  },
    ],
    'Approved'  : [{ label: 'Archive', toStatus: 'Archived', cls: 'btn-ghost' }],
    'Rejected'  : [{ label: 'Archive', toStatus: 'Archived', cls: 'btn-ghost' }],
  },
};

export default function RequestDetailPage() {
  const { id }     = useParams();
  const { user }   = useAuth();
  const navigate   = useNavigate();

  const [request,  setRequest]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [comment,  setComment]  = useState('');
  const [actioning, setActioning] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { data } = await getRequestById(id);
        setRequest(data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load request.');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleTransition = async (toStatus) => {
    setActioning(true);
    setActionError('');
    try {
      const { data } = await transitionRequest(id, { toStatus, comment });
      setRequest(data.data);
      setComment('');
      // Re-fetch to get populated history
      const fresh = await getRequestById(id);
      setRequest(fresh.data.data);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Action failed.');
    } finally {
      setActioning(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Permanently delete this request and all its history?')) return;
    try {
      await deleteRequest(id);
      navigate('/dashboard');
    } catch (err) {
      setActionError(err.response?.data?.message || 'Delete failed.');
    }
  };

  const formatDate = (iso) =>
    new Date(iso).toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });

  if (loading) return <div className="spinner-wrap"><div className="spinner" /></div>;
  if (error)   return <div className="page"><div className="alert alert-error">{error}</div></div>;
  if (!request) return null;

  const availableActions = ACTIONS[user.role]?.[request.status] || [];

  return (
    <main className="page fade-in">
      {/* ── Back ── */}
      <button className="btn btn-ghost btn-sm" style={{ marginBottom: '24px' }}
        onClick={() => navigate(-1)}>
        ← Back to Dashboard
      </button>

      <div className="detail-layout">
        {/* ── LEFT: Request Info ── */}
        <div className="detail-main">
          {/* Header */}
          <div className="card detail-header-card">
            <div className="detail-badges">
              <StatusBadge status={request.status} />
              <PriorityBadge priority={request.priority} />
              <span className="badge badge-archived" style={{ background: 'transparent', border: '1px solid var(--color-border)' }}>
                {request.stage}
              </span>
            </div>
            <h1 className="detail-title">{request.title}</h1>
            <p className="detail-description">{request.description}</p>

            {request.tags?.length > 0 && (
              <div className="detail-tags">
                {request.tags.map((t) => (
                  <span key={t} className="rc-tag">{t}</span>
                ))}
              </div>
            )}

            <hr className="divider" />

            <div className="detail-meta-grid">
              <MetaItem label="Requested by" value={request.createdBy?.name} />
              <MetaItem label="Created"       value={formatDate(request.createdAt)} />
              <MetaItem label="Last updated"  value={formatDate(request.updatedAt)} />
              {request.assignedReviewer && (
                <MetaItem label="Reviewer" value={request.assignedReviewer.name} />
              )}
              {request.assignedApprover && (
                <MetaItem label="Approver" value={request.assignedApprover.name} />
              )}
            </div>
          </div>

          {/* ── Audit History ── */}
          <div className="card">
            <h2 className="section-title">Activity Timeline</h2>
            {request.history?.length === 0 ? (
              <p className="text-muted">No history yet.</p>
            ) : (
              <ol className="timeline">
                {request.history?.map((h) => (
                  <li key={h._id} className="timeline-item">
                    <div className="timeline-dot" />
                    <div className="timeline-content">
                      <div className="timeline-header">
                        <strong>{h.actor?.name || 'System'}</strong>
                        <span className="text-muted">{formatDate(h.createdAt)}</span>
                      </div>
                      <p className="timeline-change">
                        {h.fromStatus
                          ? <><StatusBadge status={h.fromStatus} /> → <StatusBadge status={h.toStatus} /></>
                          : <><StatusBadge status={h.toStatus} /> <span className="text-muted">(created)</span></>
                        }
                      </p>
                      {h.comment && <p className="timeline-comment">"{h.comment}"</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        {/* ── RIGHT: Action Panel ── */}
        <aside className="detail-sidebar">
          {availableActions.length > 0 && (
            <div className="card action-panel">
              <h2 className="section-title">Actions</h2>

              <div className="form-group">
                <label className="form-label" htmlFor="action-comment">Comment (optional)</label>
                <textarea
                  id="action-comment"
                  className="form-textarea"
                  placeholder="Add a note or reason…"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={3}
                  maxLength={500}
                />
              </div>

              {actionError && (
                <div className="alert alert-error" style={{ marginBottom: '12px' }}>{actionError}</div>
              )}

              <div className="action-buttons">
                {availableActions.map(({ label, toStatus, cls }) => (
                  <button
                    key={toStatus}
                    id={`action-${toStatus.toLowerCase().replace(' ', '-')}`}
                    className={`btn ${cls} btn-full`}
                    onClick={() => handleTransition(toStatus)}
                    disabled={actioning}
                  >
                    {actioning ? 'Processing…' : label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Admin: delete */}
          {user.role === 'Admin' && (
            <div className="card" style={{ marginTop: '16px' }}>
              <h2 className="section-title" style={{ color: 'var(--color-rejected)' }}>Danger Zone</h2>
              <button
                id="delete-request-btn"
                className="btn btn-danger btn-full"
                onClick={handleDelete}
              >
                Delete Request
              </button>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

function MetaItem({ label, value }) {
  return (
    <div className="meta-item">
      <span className="meta-label">{label}</span>
      <span className="meta-value">{value || '—'}</span>
    </div>
  );
}
