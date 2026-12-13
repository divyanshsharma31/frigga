import React, { useState } from 'react';
import {
  STATUS_OPTIONS,
  canChangeStatus,
  canEditIssue,
  canDeleteIssue,
  formatEnumLabel,
  formatRelativeDate,
} from '../utils/formatters';

export default function IssueList({
  issues,
  currentUser,
  pagination,
  loading,
  error,
  onRetry,
  onSelectIssue,
  onEditIssue,
  onDeleteIssue,
  onQuickStatusChange,
  onPageChange,
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const allowStatusChange = canChangeStatus(currentUser);

  async function handleStatusChange(issueId, nextStatus) {
    setBusyId(issueId);
    try {
      await onQuickStatusChange(issueId, nextStatus);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteConfirm(issueId) {
    setBusyId(issueId);
    try {
      await onDeleteIssue(issueId);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  }

  if (loading && issues.length === 0) {
    return (
      <div className="panel state-box" role="status">
        <div className="spinner" aria-hidden="true" />
        <p>Loading triage queue...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel state-box state-box--error" role="alert">
        <h3>Unable to load issues</h3>
        <p>{error}</p>
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }

  if (issues.length === 0) {
    return (
      <div className="panel state-box">
        <h3>No matching issues found</h3>
        <p>Try adjusting your search or filter criteria, or report a new issue.</p>
      </div>
    );
  }

  return (
    <section className="issue-list-wrapper" aria-label="Issues list">
      <div className="issue-list">
        {issues.map((issue) => {
          const isBusy = busyId === issue._id;
          const isConfirmingDelete = confirmDeleteId === issue._id;
          const commentCount = Array.isArray(issue.comments) ? issue.comments.length : 0;
          const userCanEdit = canEditIssue(currentUser, issue);
          const userCanDelete = canDeleteIssue(currentUser, issue);

          return (
            <article key={issue._id} className="panel issue-card">
              <div className="issue-card__main">
                <div className="issue-card__badges">
                  <span className={`badge badge--priority-${issue.priority}`}>
                    {formatEnumLabel('priority', issue.priority)}
                  </span>
                  <span className={`badge badge--status-${issue.status}`}>
                    {formatEnumLabel('status', issue.status)}
                  </span>
                  <span className="badge badge--category">
                    {formatEnumLabel('category', issue.category)}
                  </span>
                </div>

                <h2 className="issue-card__title">
                  <button
                    type="button"
                    className="title-link"
                    onClick={() => onSelectIssue(issue._id)}
                  >
                    {issue.title}
                  </button>
                </h2>

                <p className="issue-card__excerpt">{issue.description}</p>

                {Array.isArray(issue.tags) && issue.tags.length > 0 && (
                  <div className="tag-row">
                    {issue.tags.map((tag) => (
                      <span key={tag} className="tag-chip">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="issue-card__meta">
                  <span>
                    Reported by <strong>{issue.reporter}</strong>
                  </span>
                  <span>
                    Assignee:{' '}
                    <strong>{issue.assignee ? issue.assignee : 'Unassigned'}</strong>
                  </span>
                  <span>
                    {commentCount} {commentCount === 1 ? 'note' : 'notes'}
                  </span>
                  <span>Updated {formatRelativeDate(issue.updatedAt || issue.createdAt)}</span>
                </div>
              </div>

              <div className="issue-card__actions">
                {allowStatusChange && (
                  <select
                    aria-label={`Change status for ${issue.title}`}
                    className="select select--compact"
                    value={issue.status}
                    disabled={isBusy}
                    onChange={(e) => handleStatusChange(issue._id, e.target.value)}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}

                <div className="action-buttons">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onSelectIssue(issue._id)}
                  >
                    Details
                  </button>

                  {userCanEdit && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onEditIssue(issue)}
                    >
                      Edit
                    </button>
                  )}

                  {userCanDelete &&
                    (isConfirmingDelete ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isBusy}
                          onClick={() => handleDeleteConfirm(issue._id)}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm text-danger"
                        onClick={() => setConfirmDeleteId(issue._id)}
                      >
                        Delete
                      </button>
                    ))}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {pagination && pagination.total > 0 && (
        <div className="pagination-bar">
          <span className="pagination-info">
            Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <div className="pagination-controls">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={pagination.page <= 1 || loading}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
