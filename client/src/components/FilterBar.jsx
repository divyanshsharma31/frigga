import React from 'react';
import {
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  CATEGORY_OPTIONS,
  SORT_OPTIONS,
  canAssignIssue,
} from '../utils/formatters';

export default function FilterBar({
  filters,
  currentUser,
  onFilterChange,
  onResetFilters,
}) {
  const showAssignedOption = canAssignIssue(currentUser);
  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.category !== 'all' ||
    filters.scope !== 'all' ||
    filters.sortBy !== 'newest';

  return (
    <section className="filter-panel" aria-label="Issue filters">
      <div className="filter-row">
        <div className="filter-search">
          <label htmlFor="issue-search" className="sr-only">
            Search issues
          </label>
          <input
            id="issue-search"
            type="search"
            className="input"
            placeholder="Search title, description, reporter, or tag..."
            value={filters.search}
            onChange={(e) => onFilterChange('search', e.target.value)}
          />
        </div>

        <div className="filter-selects">
          <select
            aria-label="Filter by ownership"
            className="select"
            value={filters.scope}
            onChange={(e) => onFilterChange('scope', e.target.value)}
          >
            <option value="all">All Issues</option>
            <option value="reported">Reported by Me</option>
            {showAssignedOption && <option value="assigned">Assigned to Me</option>}
          </select>

          <select
            aria-label="Filter by status"
            className="select"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
          >
            <option value="all">All Statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            className="select"
            value={filters.priority}
            onChange={(e) => onFilterChange('priority', e.target.value)}
          >
            <option value="all">All Priorities</option>
            {PRIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            className="select"
            value={filters.category}
            onChange={(e) => onFilterChange('category', e.target.value)}
          >
            <option value="all">All Categories</option>
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort issues"
            className="select"
            value={filters.sortBy}
            onChange={(e) => onFilterChange('sortBy', e.target.value)}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost" onClick={onResetFilters}>
              Reset
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
