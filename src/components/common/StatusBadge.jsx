import { Badge } from './UI';

const STATUS_MAP = {
  published: { label: 'Published', color: 'green' },
  pending_review: { label: 'Pending Review', color: 'yellow' },
  draft: { label: 'Draft', color: 'slate' },
  archived: { label: 'Archived', color: 'red' },

  active: { label: 'Active', color: 'green' },
  suspended: { label: 'Suspended', color: 'red' },
  deactivated: { label: 'Deactivated', color: 'slate' },
  student: { label: 'Student', color: 'blue' },
  instructor: { label: 'Instructor', color: 'slate' },
  administrator: { label: 'Admin', color: 'yellow' },
  admin: { label: 'Admin', color: 'yellow' },

  open: { label: 'Open', color: 'red' },
  under_review: { label: 'Under Review', color: 'yellow' },
  resolved: { label: 'Resolved', color: 'green' },
  dismissed: { label: 'Dismissed', color: 'slate' },

  visible: { label: 'Visible', color: 'green' },
  hidden: { label: 'Hidden', color: 'yellow' },
  removed: { label: 'Removed', color: 'red' },

  completed: { label: 'Completed', color: 'green' },
  in_progress: { label: 'In Progress', color: 'blue' },
  not_started: { label: 'Not Started', color: 'slate' },
  submitted: { label: 'Submitted', color: 'yellow' },
  evaluating: { label: 'Evaluating', color: 'yellow' },
  passed: { label: 'Passed', color: 'green' },
  failed: { label: 'Needs Fix', color: 'red' },
  error: { label: 'Error', color: 'red' },
  expired: { label: 'Expired', color: 'red' },
  valid: { label: 'Valid', color: 'green' },
  revoked: { label: 'Revoked', color: 'red' },
};

export default function StatusBadge({ status, label, className = '' }) {
  const key = String(status || '').toLowerCase();
  const meta = STATUS_MAP[key] || {
    label: status ? String(status).replace(/_/g, ' ') : 'Unknown',
    color: 'slate',
  };

  return (
    <Badge color={meta.color} className={className}>
      {label || meta.label}
    </Badge>
  );
}