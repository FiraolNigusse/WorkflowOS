/**
 * src/pages/CreateRequestPage.jsx
 *
 * Form page for Requesters (and Admins) to submit new workflow requests.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRequest } from '../api/requestApi';
import './FormPage.css';

export default function CreateRequestPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '', description: '', priority: 'Medium', tags: '',
  });
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.title.trim() || !form.description.trim()) {
      setError('Title and description are required.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title      : form.title.trim(),
        description: form.description.trim(),
        priority   : form.priority,
        tags       : form.tags ? form.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
      };
      const { data } = await createRequest(payload);
      navigate(`/requests/${data.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page fade-in">
      <div className="form-page-header">
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)}>
          ← Back
        </button>
        <div>
          <h1 className="form-page-title">New Request</h1>
          <p className="text-muted">Submit a request to begin the approval workflow</p>
        </div>
      </div>

      <div className="form-page-card card">
        {error && <div className="alert alert-error" style={{ marginBottom: '20px' }}>{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="req-title">Title *</label>
            <input
              id="req-title"
              className="form-input"
              type="text"
              name="title"
              placeholder="e.g. Budget approval for Q3 campaign"
              value={form.title}
              onChange={handleChange}
              maxLength={120}
              required
            />
            <span className="text-muted" style={{ fontSize: '11px', textAlign: 'right' }}>
              {form.title.length}/120
            </span>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="req-description">Description *</label>
            <textarea
              id="req-description"
              className="form-textarea"
              name="description"
              placeholder="Describe the request in detail…"
              value={form.description}
              onChange={handleChange}
              maxLength={2000}
              required
              rows={6}
            />
            <span className="text-muted" style={{ fontSize: '11px', textAlign: 'right' }}>
              {form.description.length}/2000
            </span>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="req-priority">Priority</label>
              <select
                id="req-priority"
                className="form-select"
                name="priority"
                value={form.priority}
                onChange={handleChange}
              >
                {['Low', 'Medium', 'High', 'Critical'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="req-tags">Tags (comma-separated)</label>
              <input
                id="req-tags"
                className="form-input"
                type="text"
                name="tags"
                placeholder="finance, Q3, marketing"
                value={form.tags}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => navigate(-1)}>
              Cancel
            </button>
            <button
              id="submit-request-btn"
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Submitting…' : 'Submit Request'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
