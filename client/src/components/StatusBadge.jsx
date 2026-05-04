/**
 * src/components/StatusBadge.jsx
 *
 * Renders a colour-coded pill for workflow status or priority.
 * Driven entirely by CSS classes from index.css.
 */

const STATUS_ICONS = {
  'Pending'   : '⏳',
  'In Review' : '🔍',
  'Approved'  : '✅',
  'Rejected'  : '❌',
  'Archived'  : '📦',
};

const STATUS_CLASS = {
  'Pending'   : 'badge-pending',
  'In Review' : 'badge-review',
  'Approved'  : 'badge-approved',
  'Rejected'  : 'badge-rejected',
  'Archived'  : 'badge-archived',
};

const PRIORITY_CLASS = {
  'Low'      : 'badge-low',
  'Medium'   : 'badge-medium',
  'High'     : 'badge-high',
  'Critical' : 'badge-critical',
};

export function StatusBadge({ status }) {
  const cls  = STATUS_CLASS[status]  || 'badge-archived';
  const icon = STATUS_ICONS[status]  || '•';
  return (
    <span className={`badge ${cls}`}>
      {icon} {status}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const cls = PRIORITY_CLASS[priority] || 'badge-medium';
  return <span className={`badge ${cls}`}>{priority}</span>;
}
