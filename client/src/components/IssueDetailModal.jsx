import React, { useEffect, useState } from 'react';
import {
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  canChangeStatus,
  canAssignIssue,
  canEditIssue,
  canDeleteIssue,
  canDeleteComment,
  formatEnumLabel,
  formatDateTime,
} from '../utils/formatters';

export default function IssueDetailModal({
  issue,
  loading,
  currentUser,
  assignableUsers = [],
  suppressEscape = false,
  onClose,
  onEdit,
  onUpdateFields,
  onDeleteIssue,
  onAddComment,
  onDeleteComment,
}) {
  const [message, setMessage] = useState('');
  const [commentError, setCommentError] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [updatingField, setUpdatingField] = useState(false);

  useEffect(() => {
    setConfirmingDelete(false);
    setCommentError('');
  }, [issue?._id]);

  useEffect(() => {
    if ((!issue && !loading) || suppressEscape) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [issue, loading, suppressEscape, onClose]);

  if (!issue && !loading) return null;

  const allowStatus = canChangeStatus(currentUser);
  const allowAssign = canAssignIssue(currentUser);
  const allowEdit = canEditIssue(currentUser, issue);
  const allowDelete = canDeleteIssue(currentUser, issue);

  async function handleQuickUpdate(patch) {
    if (!issue) return;
    setUpdatingField(true);
    try {
      await onUpdateFields(issue._id, patch);
    } finally {
      setUpdatingField(false);
    }
  }

  async function handleCommentSubmit(event) {
    event.preventDefault();
    if (!issue) return;

    if (message.trim().length < 2) {
      setCommentError('Triage note must be at least 2 characters.');
      return;
    }

    setSubmittingComment(true);
    setCommentError('');

    try {
      await onAddComment(issue._id, {
        message: message.trim(),
      });
      setMessage('');
    } catch (error) {
      setCommentError(error?.message || 'Failed to add triage note.');
    } finally {
      setSubmittingComment(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-dialog modal-dialog--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="issue-detail-title"
      >
        <div className="modal-header">
          <h2 id="issue-detail-title">{issue ? issue.title : 'Loading issue...'}</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close details"
          >
            ✕
          </button>
        </div>

        {loading && !issue ? (
          <div className="modal-body state-box">
            <div className="spinner" aria-hidden="true" />
            <p>Loading issue details...</p>
          </div>
        ) : (
          <div className="modal-body detail-stack">
            <div className="detail-toolbar">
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

              <div className="detail-quick-controls">
                {allowStatus && (
                  <select
                    aria-label="Update status"
                    className="select select--compact"
                    value={issue.status}
                    disabled={updatingField}
                    onChange={(e) => handleQuickUpdate({ status: e.target.value })}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}

                {allowEdit && (
                  <select
                    aria-label="Update priority"
                    className="select select--compact"
                    value={issue.priority}
                    disabled={updatingField}
                    onChange={(e) => handleQuickUpdate({ priority: e.target.value })}
                  >
                    {PRIORITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}

                {allowAssign && (
                  <select
                    aria-label="Assign engineer"
                    className="select select--compact"
                    value={issue.assigneeId ? String(issue.assigneeId) : ''}
                    disabled={updatingField}
                    onChange={(e) =>
                      handleQuickUpdate({ assigneeId: e.target.value || null })
                    }
                  >
                    <option value="">Unassigned</option>
                    {assignableUsers.map((member) => (
                      <option key={member._id} value={member._id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                )}

                {allowEdit && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onEdit(issue)}
                  >
                    Edit
                  </button>
                )}

                {allowDelete &&
                  (confirmingDelete ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onDeleteIssue(issue._id)}
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setConfirmingDelete(false)}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm text-danger"
                      onClick={() => setConfirmingDelete(true)}
                    >
                      Delete
                    </button>
                  ))}
              </div>
            </div>

            <div className="detail-description">
              <p>{issue.description}</p>
            </div>

            {Array.isArray(issue.tags) && issue.tags.length > 0 && (
              <div className="tag-row">
                {issue.tags.map((tag) => (
                  <span key={tag} className="tag-chip">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <dl className="detail-meta-grid">
              <div>
                <dt>Reporter</dt>
                <dd>{issue.reporter}</dd>
              </div>
              <div>
                <dt>Assignee</dt>
                <dd>{issue.assignee || 'Unassigned'}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{formatDateTime(issue.createdAt)}</dd>
              </div>
              <div>
                <dt>Resolved</dt>
                <dd>{issue.resolvedAt ? formatDateTime(issue.resolvedAt) : 'Not resolved'}</dd>
              </div>
            </dl>

            <section className="comments-section" aria-label="Triage notes">
              <h3>
                Triage Notes ({Array.isArray(issue.comments) ? issue.comments.length : 0})
              </h3>

              {Array.isArray(issue.comments) && issue.comments.length > 0 ? (
                <ul className="comment-list">
                  {issue.comments.map((comment) => (
                    <li key={comment._id} className="comment-item">
                      <div className="comment-item__header">
                        <div className="comment-item__author">
                          <strong>{comment.author}</strong>
                          {comment.authorRole && (
                            <span className={`badge badge--role-${comment.authorRole}`}>
                              {formatEnumLabel('role', comment.authorRole)}
                            </span>
                          )}
                        </div>
                        <div className="comment-item__right">
                          <span>{formatDateTime(comment.createdAt)}</span>
                          {canDeleteComment(currentUser, comment) && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs text-danger"
                              onClick={() => onDeleteComment(issue._id, comment._id)}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="comment-item__body">{comment.message}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted-text">No triage notes yet. Add the first update below.</p>
              )}

              <form className="comment-form" onSubmit={handleCommentSubmit} noValidate>
                {commentError && (
                  <div className="alert alert--error" role="alert">
                    {commentError}
                  </div>
                )}

                <div className="form-field">
                  <label htmlFor="comment-message">
                    Add note as <strong>{currentUser?.name}</strong>
                  </label>
                  <input
                    id="comment-message"
                    type="text"
                    className="input"
                    placeholder="Root cause findings, mitigation, or handoff note"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={1000}
                  />
                </div>

                <div className="comment-form__actions">
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={submittingComment}
                  >
                    {submittingComment ? 'Posting...' : 'Add Note'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
