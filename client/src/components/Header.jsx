import React from 'react';
import { formatEnumLabel } from '../utils/formatters';

export default function Header({ healthStatus, currentUser, onCreateClick, onLogout }) {
  const isDbConnected = healthStatus?.database === 'connected';
  const statusLabel =
    healthStatus === null
      ? 'Checking API...'
      : healthStatus.ok
      ? isDbConnected
        ? 'API & MongoDB Online'
        : `API Online (${healthStatus.database})`
      : 'API Offline';

  const statusClass =
    healthStatus === null
      ? 'status-pill status-pill--neutral'
      : healthStatus.ok && isDbConnected
      ? 'status-pill status-pill--ok'
      : 'status-pill status-pill--warn';

  return (
    <header className="app-header">
      <div className="container header-inner">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            TD
          </div>
          <div>
            <h1 className="brand-title">TriageDesk</h1>
            <p className="brand-subtitle">
              Role-based engineering issue &amp; incident tracker
            </p>
          </div>
        </div>

        <div className="header-actions">
          <span className={statusClass} title="Backend and database status">
            <span className="status-dot" aria-hidden="true" />
            {statusLabel}
          </span>

          {currentUser && (
            <>
              <div className="user-pill" title={currentUser.email}>
                <span className="user-pill__name">{currentUser.name}</span>
                <span className={`badge badge--role-${currentUser.role}`}>
                  {formatEnumLabel('role', currentUser.role)}
                </span>
              </div>

              <button type="button" className="btn btn-primary" onClick={onCreateClick}>
                + Report Issue
              </button>

              <button type="button" className="btn btn-ghost btn-sm" onClick={onLogout}>
                Sign Out
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
