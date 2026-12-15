import React from 'react';
import NotificationBell from '../components/NotificationBell';
import PageLayout from '../components/PageLayout';
import { useAuth } from '../context/AuthContext';
import { useMonitors } from '../hooks/useMonitors';

const StatCard = ({ title, className = '', children }) => (
  <article className="stat-card">
    <h3>{title}</h3>
    <p className={`stat-number ${className}`}>{children}</p>
  </article>
);

const OverviewDashboard = ({ onNavigate, onOpenMonitor }) => {
  const { user } = useAuth();
  const { monitors, error } = useMonitors();

  const countWithStatus = (status) => monitors.filter((monitor) => monitor.currentStatus === status).length;
  const downCount = countWithStatus('DOWN');
  const averageInterval = monitors.length > 0
    ? Math.round(monitors.reduce((sum, monitor) => sum + monitor.intervalMinutes, 0) / monitors.length)
    : 0;

  return (
    <PageLayout
      current="dashboard"
      onNavigate={onNavigate}
      title="Dashboard Overview"
      subtitle={`Welcome back, ${user.name}`}
      actions={<NotificationBell monitors={monitors} onOpenMonitor={onOpenMonitor} />}
    >
      {error && <div className="alert error">{error}</div>}

      <section className="stats-grid">
        <StatCard title="Total Monitors">{monitors.length}</StatCard>
        <StatCard title="Currently Up" className="good">{countWithStatus('UP')}</StatCard>
        <StatCard title="Currently Down" className={downCount > 0 ? 'bad' : ''}>{downCount}</StatCard>
        <StatCard title="Avg Check Interval">{averageInterval} min</StatCard>
      </section>

      <section className="panel">
        <div className="panel-head">
          <h2>Recent Monitors</h2>
          <button type="button" className="btn primary" onClick={() => onNavigate('monitors')}>Manage All</button>
        </div>

        {monitors.length === 0 ? (
          <p className="empty">No monitors yet. Add your first monitor on the Monitors page.</p>
        ) : (
          <div className="monitor-table">
            {monitors.slice(0, 5).map((monitor) => (
              <div key={monitor.id} className="monitor-row">
                <div className="monitor-main" onClick={() => onOpenMonitor(monitor.id)} role="button" tabIndex={0}>
                  <p className="monitor-title">{monitor.name || monitor.url}</p>
                  <p className="monitor-meta">{monitor.url}</p>
                  <p className="monitor-meta">Check every {monitor.intervalMinutes} min</p>
                </div>
                <div className="monitor-actions">
                  <button type="button" className="btn small" onClick={() => onOpenMonitor(monitor.id)}>View</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </PageLayout>
  );
};

export default OverviewDashboard;
