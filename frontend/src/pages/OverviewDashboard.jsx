import React from 'react';
import { Link } from 'react-router';
import MonitorRow from '../components/MonitorRow';
import NotificationBell from '../components/NotificationBell';
import PageLayout from '../components/PageLayout';
import Stat from '../components/Stat';
import ErrorMessage from '../components/ui/ErrorMessage';
import Loading from '../components/ui/Loading';
import { useMonitors } from '../hooks/useMonitors';
import { plural } from '../utils/format';

const SHOWN = 5;
const STATUS_ORDER = { DOWN: 0, UNKNOWN: 1, UP: 2 };

// Sites with a problem come first.
const byUrgency = (a, b) => (
  STATUS_ORDER[a.currentStatus] - STATUS_ORDER[b.currentStatus] || (a.name || a.url).localeCompare(b.name || b.url)
);

const countWithStatus = (monitors, status) => monitors.filter((monitor) => monitor.currentStatus === status).length;

const describeStatus = (monitors) => {
  const total = plural(monitors.length, 'website');
  const down = countWithStatus(monitors, 'DOWN');
  return down > 0 ? `${down} of ${total} down` : `${countWithStatus(monitors, 'UP')} of ${total} up`;
};

const Figures = ({ monitors }) => {
  const averageInterval = monitors.length > 0
    ? Math.round(monitors.reduce((sum, monitor) => sum + monitor.intervalMinutes, 0) / monitors.length)
    : 0;
  return (
    <section className="stats" aria-label="Key figures">
      <Stat title="Monitors">{monitors.length}</Stat>
      <Stat title="Up now">{countWithStatus(monitors, 'UP')}</Stat>
      <Stat title="Down now">{countWithStatus(monitors, 'DOWN')}</Stat>
      <Stat title="Average check interval">{averageInterval} min</Stat>
    </section>
  );
};

const OverviewDashboard = () => {
  const { monitors, error, reload } = useMonitors();

  return (
    <PageLayout
      title="Dashboard"
      subtitle={monitors && describeStatus(monitors)}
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
