const {
  ISSUE_STATUSES,
  ISSUE_PRIORITIES,
  ISSUE_CATEGORIES,
} = require('../models/Issue');

/**
 * Custom HTTP error carrying a status code and optional field-level details.
 */
class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

const UPDATABLE_FIELDS = [
  'title',
  'description',
  'status',
  'priority',
  'category',
  'assigneeId',
  'tags',
];

function validateTextField(value, { label, min, max, required }) {
  if (value === undefined || value === null) {
    return required ? { error: `${label} is required.` } : { value: undefined };
  }
  if (typeof value !== 'string') {
    return { error: `${label} must be a string.` };
  }
  const trimmed = value.trim();
  if (required && trimmed.length === 0) {
    return { error: `${label} is required.` };
  }
  if (trimmed.length > 0 && trimmed.length < min) {
    return { error: `${label} must be at least ${min} characters.` };
  }
  if (trimmed.length > max) {
    return { error: `${label} cannot exceed ${max} characters.` };
  }
  return { value: trimmed };
}

function validateEnumField(value, allowedValues, label) {
  if (value === undefined) {
    return { value: undefined };
  }
  if (typeof value !== 'string' || !allowedValues.includes(value)) {
    return { error: `${label} must be one of: ${allowedValues.join(', ')}.` };
  }
  return { value };
}

function validateAssigneeId(value) {
  if (value === undefined) {
    return { value: undefined };
  }
  if (value === null || value === '') {
    return { value: null };
  }
  if (typeof value !== 'string') {
    return { error: 'Assignee ID must be a string or null.' };
  }
  return { value: value.trim() || null };
}

function normalizeTags(rawTags) {
  if (rawTags === undefined) {
    return { value: undefined };
  }

  let items;
  if (Array.isArray(rawTags)) {
    items = rawTags;
  } else if (typeof rawTags === 'string') {
    items = rawTags.split(',');
  } else {
    return { error: 'Tags must be an array of strings or a comma-separated string.' };
  }

  const seen = new Set();
  const normalized = [];

  for (const item of items) {
    if (typeof item !== 'string') {
      return { error: 'Each tag must be a string.' };
    }
    const clean = item.trim().toLowerCase();
    if (!clean) continue;
    if (clean.length > 24) {
      return { error: 'Each tag cannot exceed 24 characters.' };
    }
    if (!seen.has(clean)) {
      seen.add(clean);
      normalized.push(clean);
    }
  }

  if (normalized.length > 8) {
    return { error: 'An issue can have at most 8 tags.' };
  }

  return { value: normalized };
}

function validateFields(payload, { isUpdate }) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      errors: { body: 'Request body must be a JSON object.' },
      data: null,
    };
  }

  const errors = {};
  const data = {};

  const hasField = (key) => Object.prototype.hasOwnProperty.call(payload, key);

  if (!isUpdate || hasField('title')) {
    const res = validateTextField(payload.title, { label: 'Title', min: 3, max: 140, required: true });
    if (res.error) errors.title = res.error;
    else data.title = res.value;
  }

  if (!isUpdate || hasField('description')) {
    const res = validateTextField(payload.description, { label: 'Description', min: 10, max: 3000, required: true });
    if (res.error) errors.description = res.error;
    else data.description = res.value;
  }

  if (hasField('assigneeId')) {
    const res = validateAssigneeId(payload.assigneeId);
    if (res.error) errors.assigneeId = res.error;
    else if (res.value !== undefined) data.assigneeId = res.value;
  }

  if (hasField('status')) {
    const res = validateEnumField(payload.status, ISSUE_STATUSES, 'Status');
    if (res.error) errors.status = res.error;
    else if (res.value !== undefined) data.status = res.value;
  }

  if (hasField('priority')) {
    const res = validateEnumField(payload.priority, ISSUE_PRIORITIES, 'Priority');
    if (res.error) errors.priority = res.error;
    else if (res.value !== undefined) data.priority = res.value;
  }

  if (hasField('category')) {
    const res = validateEnumField(payload.category, ISSUE_CATEGORIES, 'Category');
    if (res.error) errors.category = res.error;
    else if (res.value !== undefined) data.category = res.value;
  }

  if (hasField('tags')) {
    const res = normalizeTags(payload.tags);
    if (res.error) errors.tags = res.error;
    else if (res.value !== undefined) data.tags = res.value;
  }

  if (isUpdate && Object.keys(data).length === 0 && Object.keys(errors).length === 0) {
    errors.body = `Provide at least one valid field to update: ${UPDATABLE_FIELDS.join(', ')}.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}

function validateCreateIssue(payload) {
  return validateFields(payload, { isUpdate: false });
}

function validateUpdateIssue(payload) {
  return validateFields(payload, { isUpdate: true });
}

function validateComment(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      errors: { body: 'Request body must be a JSON object.' },
      data: null,
    };
  }

  const errors = {};
  const data = {};

  const messageRes = validateTextField(payload.message, {
    label: 'Comment message',
    min: 2,
    max: 1000,
    required: true,
  });
  if (messageRes.error) errors.message = messageRes.error;
  else data.message = messageRes.value;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data,
  };
}

/**
 * Escapes special RegExp characters in user search queries.
 */
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  ApiError,
  validateCreateIssue,
  validateUpdateIssue,
  validateComment,
  normalizeTags,
  escapeRegex,
};
