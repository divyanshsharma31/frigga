import React, { useState } from 'react';
import { ROLE_OPTIONS } from '../utils/formatters';

const DEMO_ACCOUNTS = [
  {
    name: 'Maya Chen',
    email: 'maya@triagedesk.dev',
    role: 'reporter',
    note: 'Report bugs & manage own open issues',
  },
  {
    name: 'Devon Brooks',
    email: 'devon@triagedesk.dev',
    role: 'engineer',
    note: 'Assign, triage & resolve issues',
  },
  {
    name: 'Priya Nair',
    email: 'priya@triagedesk.dev',
    role: 'admin',
    note: 'Full triage & delete permissions',
  },
];

export default function AuthScreen({ onLogin, onRegister }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('reporter');
  const [fieldErrors, setFieldErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function switchMode(nextMode) {
    setMode(nextMode);
    setFieldErrors({});
    setAuthError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldErrors({});
    setAuthError('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await onLogin({ email: email.trim(), password });
      } else {
        await onRegister({ name: name.trim(), email: email.trim(), password, role });
      }
    } catch (error) {
      if (error?.details && typeof error.details === 'object') {
        setFieldErrors(error.details);
      }
      setAuthError(error?.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin(demoEmail) {
    setFieldErrors({});
    setAuthError('');
    setSubmitting(true);
    try {
      await onLogin({ email: demoEmail, password: 'Demo@1234' });
    } catch (error) {
      setAuthError(
        `${error?.message || 'Demo login failed.'} Make sure you ran "npm run seed" first.`
      );
    } finally {
      setSubmitting(false);
    }
  }

  const selectedRoleInfo = ROLE_OPTIONS.find((item) => item.value === role);

  return (
    <section className="auth-layout" aria-label="Authentication">
      <div className="panel auth-card">
        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`auth-tab ${mode === 'login' ? 'is-active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`auth-tab ${mode === 'register' ? 'is-active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Create Account
          </button>
        </div>

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          {authError && (
            <div className="alert alert--error" role="alert">
              {authError}
            </div>
          )}

          {mode === 'register' && (
            <div className="form-field">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                className={`input ${fieldErrors.name ? 'input--error' : ''}`}
                placeholder="e.g. Alex Rivera"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>
          )}

          <div className="form-field">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              className={`input ${fieldErrors.email ? 'input--error' : ''}`}
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
          </div>

          <div className="form-field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              className={`input ${fieldErrors.password ? 'input--error' : ''}`}
              placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {fieldErrors.password && (
              <span className="field-error">{fieldErrors.password}</span>
            )}
          </div>

          {mode === 'register' && (
            <div className="form-field">
              <label htmlFor="auth-role">Team Role</label>
              <select
                id="auth-role"
                className="select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {selectedRoleInfo && (
                <span className="muted-text">{selectedRoleInfo.summary}</span>
              )}
              {fieldErrors.role && <span className="field-error">{fieldErrors.role}</span>}
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>
      </div>

      <aside className="panel demo-card">
        <h2>Quick Demo Accounts</h2>
        <p className="muted-text">
          Test role-based permissions immediately after running <code>npm run seed</code>{' '}
          (password: <code>Demo@1234</code>):
        </p>

        <div className="demo-list">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              className="demo-account-btn"
              disabled={submitting}
              onClick={() => handleDemoLogin(account.email)}
            >
              <div className="demo-account-btn__top">
                <strong>{account.name}</strong>
                <span className={`badge badge--role-${account.role}`}>
                  {account.role}
                </span>
              </div>
              <span className="demo-account-btn__email">{account.email}</span>
              <span className="demo-account-btn__note">{account.note}</span>
            </button>
          ))}
        </div>
      </aside>
    </section>
  );
}
