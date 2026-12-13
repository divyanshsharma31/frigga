import React from 'react';

export default function StatsBar({ stats, activeStatus, activePriority, onQuickFilter }) {
  const cards = [
    {
      id: 'total',
      label: 'Total Issues',
      value: stats?.total ?? 0,
      tone: 'neutral',
      active: activeStatus === 'all' && activePriority === 'all',
      filter: { status: 'all', priority: 'all' },
    },
    {
      id: 'open',
      label: 'Open',
      value: stats?.byStatus?.open ?? 0,
      tone: 'open',
      active: activeStatus === 'open',
      filter: { status: 'open', priority: 'all' },
    },
    {
      id: 'in_progress',
      label: 'In Progress',
      value: stats?.byStatus?.in_progress ?? 0,
      tone: 'progress',
      active: activeStatus === 'in_progress',
      filter: { status: 'in_progress', priority: 'all' },
    },
    {
      id: 'resolved',
      label: 'Resolved',
      value: stats?.byStatus?.resolved ?? 0,
      tone: 'resolved',
      active: activeStatus === 'resolved',
      filter: { status: 'resolved', priority: 'all' },
    },
    {
      id: 'critical',
      label: 'Open Critical',
      value: stats?.openCritical ?? 0,
      tone: 'critical',
      active: activePriority === 'critical' && activeStatus === 'all',
      filter: { status: 'all', priority: 'critical' },
    },
  ];

  return (
    <section className="stats-grid" aria-label="Issue summary statistics">
      {cards.map((card) => (
        <button
          key={card.id}
          type="button"
          className={`stat-card stat-card--${card.tone} ${card.active ? 'is-active' : ''}`}
          onClick={() => onQuickFilter(card.filter)}
        >
          <span className="stat-label">{card.label}</span>
          <span className="stat-value">{card.value}</span>
        </button>
      ))}
    </section>
  );
}
