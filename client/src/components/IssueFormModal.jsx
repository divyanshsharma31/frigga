import React, { useEffect, useState } from 'react';
import {
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  CATEGORY_OPTIONS,
  canChangeStatus,
  canAssignIssue,
  formatEnumLabel,
} from '../utils/formatters';

const EMPTY_FORM = {
  title: '',
  description: '',
  status: 'open',
  priority: 'medium',
  category: 'bug',
  assigneeId: '',
  tags: '',
};

function validateClientForm(form) {
  const errors = {};
  if (form.title.trim().length < 3) {
    errors.title = 'Title must be at least 3 characters.';
  }
  if (form.description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters.';
  }
  return errors;
}

export default function IssueFormModal({
  isOpen,
  initialIssue,
  currentUser,
  assignableUsers = [],
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const isEditing = Boolean(initialIssue);
  const allowStatus = canChangeStatus(currentUser);
  const allowAssign = canAssignIssue(currentUser);

  useEffect(() => {
    if (!isOpen) return;
    if (initialIssue) {
      setForm({
        title: initialIssue.title || '',
        description: initialIssue.description || '',
        status: initialIssue.status || 'open',
        priority: initialIssue.priority || 'medium',
        category: initialIssue.category || 'bug',
        assigneeId: initialIssue.assigneeId ? String(initialIssue.assigneeId) : '',
        tags: Array.isArray(initialIssue.tags) ? initialIssue.tags.join(', ') : '',
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setFieldErrors({});
    setSubmitError('');
  }, [isOpen, initialIssue]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, saving, onClose]);

  if (!isOpen) return null;

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const clientErrors = validateClientForm(form);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setSaving(true);
    setSubmitError('');
    setFieldErrors({});

    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        category: form.category,
        tags: form.tags,
      };

      if (allowStatus) {
        payload.status = form.status;
      }
      if (allowAssign) {
        payload.assigneeId = form.assigneeId || null;
      }

      await onSave(payload, initialIssue?._id || null);
      onClose();
    } catch (error) {
      if (error?.details && typeof error.details === 'object') {
        setFieldErrors(error.details);
      }
      setSubmitError(error?.message || 'Failed to save issue.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="issue-form-title"
      >
        <div className="modal-header">
          <h2 id="issue-form-title">
            {isEditing ? 'Edit Issue' : 'Report New Issue'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        <form className="modal-body form-stack" onSubmit={handleSubmit} noValidate>
          {submitError && (
            <div className="alert alert--error" role="alert">
              {submitError}
            </div>
          )}

          <p className="muted-text">
            Reporter: <strong>{initialIssue?.reporter || currentUser?.name}</strong>
          </p>

          <div className="form-field">
            <label htmlFor="form-title">Title *</label>
            <input
              id="form-title"
              type="text"
              className={`input ${fieldErrors.title ? 'input--error' : ''}`}
              placeholder="Concise summary of the bug or incident"
              value={form.title}
              onChange={(e) => handleChange('title', e.target.value)}
              maxLength={140}
            />
            {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="form-description">Description *</label>
            <textarea
              id="form-description"
              rows={4}
              className={`textarea ${fieldErrors.description ? 'input--error' : ''}`}
              placeholder="Steps to reproduce, impact, environment, or expected behavior"
              value={form.description}
              onChange={(e) => handleChange('description', e.target.value)}
              maxLength={3000}
            />
            {fieldErrors.description && (
              <span className="field-error">{fieldErrors.description}</span>
            )}
          </div>

          <div className={allowStatus ? 'form-grid-3' : 'form-grid-2'}>
            <div className="form-field">
              <label htmlFor="form-priority">Priority</label>
              <select
                id="form-priority"
                className="select"
                value={form.priority}
                onChange={(e) => handleChange('priority', e.target.value)}
              >
                {PRIORITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {allowStatus && (
              <div className="form-field">
                <label htmlFor="form-status">Status</label>
                <select
                  id="form-status"
                  className="select"
                  value={form.status}
                  onChange={(e) => handleChange('status', e.target.value)}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-field">
              <label htmlFor="form-category">Category</label>
              <select
                id="form-category"
                className="select"
                value={form.category}
                onChange={(e) => handleChange('category', e.target.value)}
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {allowAssign && (
            <div className="form-field">
              <label htmlFor="form-assignee">Assignee (Engineers &amp; Admins)</label>
              <select
                id="form-assignee"
                className="select"
                value={form.assigneeId}
                onChange={(e) => handleChange('assigneeId', e.target.value)}
              >
                <option value="">Unassigned</option>
                {assignableUsers.map((member) => (
                  <option key={member._id} value={member._id}>
                    {member.name} ({formatEnumLabel('role', member.role)})
                  </option>
                ))}
              </select>
              {fieldErrors.assigneeId && (
                <span className="field-error">{fieldErrors.assigneeId}</span>
              )}
            </div>
          )}

          <div className="form-field">
            <label htmlFor="form-tags">Tags (comma-separated, max 8)</label>
            <input
              id="form-tags"
              type="text"
              className={`input ${fieldErrors.tags ? 'input--error' : ''}`}
              placeholder="e.g. auth, mongodb, production"
              value={form.tags}
              onChange={(e) => handleChange('tags', e.target.value)}
            />
            {fieldErrors.tags && <span className="field-error">{fieldErrors.tags}</span>}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Issue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
