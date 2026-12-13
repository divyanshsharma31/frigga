export const ROLE_OPTIONS = [
  {
    value: 'reporter',
    label: 'Reporter',
    summary: 'Report bugs, track status, comment, and edit/delete your own open issues.',
  },
  {
    value: 'engineer',
    label: 'Engineer',
    summary: 'Triage, assign, change status/priority, and resolve issues.',
  },
  {
    value: 'admin',
    label: 'Admin',
    summary: 'Full triage access plus permission to delete any issue or note.',
  },
];

export const STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' },
];

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export const CATEGORY_OPTIONS = [
  { value: 'bug', label: 'Bug' },
  { value: 'performance', label: 'Performance' },
  { value: 'security', label: 'Security' },
  { value: 'ui', label: 'UI / UX' },
  { value: 'infrastructure', label: 'Infrastructure' },
  { value: 'feature', label: 'Feature' },
];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'updated', label: 'Recently Updated' },
  { value: 'title', label: 'Title (A-Z)' },
];

const LABEL_LOOKUPS = {
  role: Object.fromEntries(ROLE_OPTIONS.map((item) => [item.value, item.label])),
  status: Object.fromEntries(STATUS_OPTIONS.map((item) => [item.value, item.label])),
  priority: Object.fromEntries(PRIORITY_OPTIONS.map((item) => [item.value, item.label])),
  category: Object.fromEntries(CATEGORY_OPTIONS.map((item) => [item.value, item.label])),
};

export function formatEnumLabel(group, value) {
  return LABEL_LOOKUPS[group]?.[value] || value || '—';
}

export function canChangeStatus(user) {
  return user?.role === 'engineer' || user?.role === 'admin';
}

export function canAssignIssue(user) {
  return user?.role === 'engineer' || user?.role === 'admin';
}

export function canEditIssue(user, issue) {
  if (!user || !issue) return false;
  if (user.role === 'admin' || user.role === 'engineer') return true;
  return (
    user.role === 'reporter' &&
    String(issue.reporterId) === String(user._id) &&
    issue.status === 'open'
  );
}

export function canDeleteIssue(user, issue) {
  if (!user || !issue) return false;
  if (user.role === 'admin') return true;
  return (
    user.role === 'reporter' &&
    String(issue.reporterId) === String(user._id) &&
    issue.status === 'open'
  );
}

export function canDeleteComment(user, comment) {
  if (!user || !comment) return false;
  if (user.role === 'admin') return true;
  return String(comment.authorId) === String(user._id);
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatRelativeDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return 'just now';
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)}m ago`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)}h ago`;
  if (diffSeconds < 604800) return `${Math.floor(diffSeconds / 86400)}d ago`;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}
