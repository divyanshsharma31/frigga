const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  validateCreateIssue,
  validateUpdateIssue,
  validateComment,
  normalizeTags,
  escapeRegex,
} = require('../src/validators/issueValidator');
const {
  validateRegister,
  validateLogin,
} = require('../src/validators/authValidator');

describe('issueValidator', () => {
  it('accepts valid issue payload and trims/normalizes fields', () => {
    const result = validateCreateIssue({
      title: '  Login timeout on SSO callback  ',
      description: '  Users see a 504 timeout after IdP redirects back to /callback.  ',
      assigneeId: '507f1f77bcf86cd799439011',
      status: 'open',
      priority: 'high',
      category: 'bug',
      tags: 'Auth, SSO, auth,  Production ',
    });

    assert.equal(result.valid, true);
    assert.deepEqual(result.errors, {});
    assert.equal(result.data.title, 'Login timeout on SSO callback');
    assert.equal(result.data.assigneeId, '507f1f77bcf86cd799439011');
    assert.deepEqual(result.data.tags, ['auth', 'sso', 'production']);
  });

  it('rejects missing or too-short required fields on create', () => {
    const result = validateCreateIssue({
      title: 'ab',
      description: 'short',
      priority: 'urgent',
    });

    assert.equal(result.valid, false);
    assert.ok(result.errors.title);
    assert.ok(result.errors.description);
    assert.ok(result.errors.priority);
  });

  it('validates partial updates and rejects empty update objects', () => {
    const emptyResult = validateUpdateIssue({});
    assert.equal(emptyResult.valid, false);
    assert.ok(emptyResult.errors.body);

    const partialResult = validateUpdateIssue({ status: 'resolved', assigneeId: '' });
    assert.equal(partialResult.valid, true);
    assert.equal(partialResult.data.status, 'resolved');
    assert.equal(partialResult.data.assigneeId, null);
  });

  it('enforces tag limits and valid comment payloads', () => {
    const tooManyTags = normalizeTags(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']);
    assert.ok(tooManyTags.error);

    const validComment = validateComment({ message: 'Investigating logs now.' });
    assert.equal(validComment.valid, true);

    const invalidComment = validateComment({ message: ' ' });
    assert.equal(invalidComment.valid, false);
    assert.ok(invalidComment.errors.message);
  });

  it('escapes regex metacharacters safely', () => {
    assert.equal(escapeRegex('api/v1/users?id=(1)+[2]'), 'api/v1/users\\?id=\\(1\\)\\+\\[2\\]');
  });
});

describe('authValidator', () => {
  it('validates registration fields and defaults role to reporter', () => {
    const res = validateRegister({
      name: '  Maya Chen  ',
      email: 'Maya@Example.COM ',
      password: 'Password123',
    });

    assert.equal(res.valid, true);
    assert.equal(res.data.name, 'Maya Chen');
    assert.equal(res.data.email, 'maya@example.com');
    assert.equal(res.data.role, 'reporter');
  });

  it('rejects invalid email, short password, and unknown role', () => {
    const res = validateRegister({
      name: 'A',
      email: 'not-an-email',
      password: '123',
      role: 'superadmin',
    });

    assert.equal(res.valid, false);
    assert.ok(res.errors.name);
    assert.ok(res.errors.email);
    assert.ok(res.errors.password);
    assert.ok(res.errors.role);
  });

  it('validates login input', () => {
    const ok = validateLogin({ email: 'devon@triagedesk.dev', password: 'secret' });
    assert.equal(ok.valid, true);

    const bad = validateLogin({ email: 'bad', password: '' });
    assert.equal(bad.valid, false);
    assert.ok(bad.errors.email);
    assert.ok(bad.errors.password);
  });
});
