import React from 'react';
import { Link } from 'react-router';
import AlertPanel from '../components/monitor/AlertPanel';
import ClientPanel from '../components/monitor/ClientPanel';
import DayTimeline from '../components/monitor/DayTimeline';
import LogsPanel from '../components/monitor/LogsPanel';
import MonitorStats from '../components/monitor/MonitorStats';
import ResponseTimeChart from '../components/monitor/ResponseTimeChart';
import StatusCalendar from '../components/monitor/StatusCalendar';
import TeamAccessPanel from '../components/monitor/TeamAccessPanel';
import PageLayout from '../components/PageLayout';
import ErrorMessage from '../components/ui/ErrorMessage';
import Loading from '../components/ui/Loading';
import { useMonitorDetails } from '../hooks/useMonitorDetails';
import { useMonitorShares } from '../hooks/useMonitorShares';
import { plural } from '../utils/format';

const describe = (monitor) => (
  `Checked every ${plural(monitor.intervalMinutes, 'minute')}. DOWN alert after ${plural(monitor.alertThreshold, 'failed check')}. Your role: ${monitor.accessRole}.`
);

const MonitorDetails = ({ id }) => {
  const { details, error, period, setPeriod, clearLogs, setMonitor } = useMonitorDetails(id);
  const monitor = details?.monitor;
  const team = useMonitorShares(id, Boolean(monitor?.canManageShares));
  const people = [team.owner, ...team.shares.map((share) => share.user)].filter(Boolean);

  return (
    <PageLayout
      title={monitor ? monitor.name || monitor.url : 'Monitor'}
      subtitle={monitor && <a href={monitor.url} target="_blank" rel="noopener noreferrer">{monitor.url}</a>}
      actions={(
        <>
          <Link to="/monitors" className="btn">All monitors</Link>
          {monitor?.canEdit && <Link to={`/monitors/${id}/edit`} className="btn primary">Edit monitor</Link>}
        </>
      )}
    >
      <ErrorMessage message={error} />
      {!monitor && !error && <Loading label="Loading monitor..." />}

      {monitor && (
        <>
          <p className="subtext monitor-summary">{describe(monitor)}</p>
          <MonitorStats monitor={monitor} summary={details.summary} />
          <DayTimeline monitorId={id} bars={details.bars24h} />
          <ResponseTimeChart logs={details.logs} />
          <StatusCalendar logs={details.logs} />
          <LogsPanel
            logs={details.logs}
            period={period}
            onPeriodChange={setPeriod}
            canClear={monitor.canEdit}
            onClear={clearLogs}
          />
          <ClientPanel clientId={monitor.clientId} />
          {monitor.canManageShares && (
            <TeamAccessPanel
              monitorId={id}
              owner={team.owner}
              shares={team.shares}
              loadError={team.error}
              onChanged={team.reload}
            />
          )}
          <AlertPanel monitor={monitor} people={people} onMonitorChange={setMonitor} />
        </>
      )}
    </PageLayout>
  );
};

export default MonitorDetails;
