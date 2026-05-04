/**
 * src/components/RequestCard.jsx
 *
 * Summary card displayed in the dashboard list.
 * Clicking anywhere navigates to the request detail page.
 */
import { useNavigate } from 'react-router-dom';
import { StatusBadge, PriorityBadge } from './StatusBadge';
import './RequestCard.css';

export default function RequestCard({ request }) {
  const navigate = useNavigate();

  const formatDate = (iso) =>
    new Date(iso).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
    });

  return (
    <article
      className="request-card fade-in"
      onClick={() => navigate(`/requests/${request._id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/requests/${request._id}`)}
    >
      <div className="rc-header">
        <h3 className="rc-title">{request.title}</h3>
        <div className="rc-badges">
          <StatusBadge   status={request.status} />
          <PriorityBadge priority={request.priority} />
        </div>
      </div>

      <p className="rc-description">{request.description}</p>

      <div className="rc-meta">
        <span className="rc-meta-item">
          <span className="rc-meta-label">Stage</span>
          <span>{request.stage}</span>
        </span>
        <span className="rc-meta-item">
          <span className="rc-meta-label">By</span>
          <span>{request.createdBy?.name || '—'}</span>
        </span>
        <span className="rc-meta-item">
          <span className="rc-meta-label">Created</span>
          <span>{formatDate(request.createdAt)}</span>
        </span>
        {request.tags?.length > 0 && (
          <span className="rc-meta-item rc-tags">
            {request.tags.map((t) => (
              <span key={t} className="rc-tag">{t}</span>
            ))}
          </span>
        )}
      </div>
    </article>
  );
}
