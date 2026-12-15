import React from 'react';
import { Link } from 'react-router';
import MonitorRow from '../components/MonitorRow';
import NotificationBell from '../components/NotificationBell';
import PageLayout from '../components/PageLayout';
import Stat from '../components/Stat';
import ErrorMessage from '../components/ui/ErrorMessage';
import Loading from '../components/ui/Loading';
import { useAuth } from '../context/AuthContext';
import { useMonitors } from '../hooks/useMonitors';

const SHOWN = 5;
const STATUS_ORDER = { DOWN: 0, UNKNOWN: 1, UP: 2 };

// Sites with a problem come first.
const byUrgency = (a, b) => (
  STATUS_ORDER[a.currentStatus] - STATUS_ORDER[b.currentStatus] || (a.name || a.url).localeCompare(b.name || b.url)
);

const Figures = ({ monitors }) => {
  const countWithStatus = (status) => monitors.filter((monitor) => monitor.currentStatus === status).length;
  const averageInterval = monitors.length > 0
    ? Math.round(monitors.reduce((sum, monitor) => sum + monitor.intervalMinutes, 0) / monitors.length)
    : 0;
  return (
    <section className="stats" aria-label="Key figures">
      <Stat title="Monitors">{monitors.length}</Stat>
      <Stat title="Up now">{countWithStatus('UP')}</Stat>
      <Stat title="Down now">{countWithStatus('DOWN')}</Stat>
      <Stat title="Average check interval">{averageInterval} min</Stat>
    </section>
  );
};

const OverviewDashboard = () => {
  const { user } = useAuth();
  const { monitors, error, reload } = useMonitors();

  return (
    <PageLayout
      title="Dashboard"
      subtitle={`Welcome back, ${user.name}`}
      actions={<NotificationBell monitors={monitors || []} />}
    >
      <ErrorMessage message={error} onRetry={reload} />
      {!monitors && !error && <Loading label="Loading monitors..." />}

      {monitors && (
        <>
          <Figures monitors={monitors} />
          <section className="panel">
            <div className="panel-head">
              <h2>Monitors, problems first</h2>
              <Link to="/monitors" className="btn">All monitors</Link>
            </div>
            {monitors.length === 0 ? (
              <p className="empty">No monitors yet. Add your first one under <Link to="/monitors">Monitors</Link>.</p>
            ) : (
              <div className="rows">
                {[...monitors].sort(byUrgency).slice(0, SHOWN).map((monitor) => <MonitorRow key={monitor.id} monitor={monitor} />)}
              </div>
            )}
          </section>
        </>
      )}
    </PageLayout>
  );
};

export default OverviewDashboard;
