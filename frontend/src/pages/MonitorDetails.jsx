import React from 'react';
import AlertPanel from '../components/monitor/AlertPanel';
import ClientPanel from '../components/monitor/ClientPanel';
import DayTimeline from '../components/monitor/DayTimeline';
import LogsPanel from '../components/monitor/LogsPanel';
import MonitorStats from '../components/monitor/MonitorStats';
import ResponseTimeChart from '../components/monitor/ResponseTimeChart';
import StatusCalendar from '../components/monitor/StatusCalendar';
import TeamAccessPanel from '../components/monitor/TeamAccessPanel';
import PageLayout from '../components/PageLayout';
import { useMonitorDetails } from '../hooks/useMonitorDetails';
import { useMonitorShares } from '../hooks/useMonitorShares';

const MonitorHeader = ({ monitor, onEdit }) => (
  <section className="panel">
    <div className="panel-head split">
      <div>
        <h2>{monitor.name || monitor.url}</h2>
        <p className="subtext">{monitor.url}</p>
        <p className="subtext">
          Interval: every {monitor.intervalMinutes} minute(s), DOWN alert after {monitor.alertThreshold} failed check(s)
        </p>
        <p className="subtext">Access role: {monitor.accessRole}</p>
      </div>
      {monitor.canEdit && (
        <button type="button" className="btn primary" onClick={onEdit}>Edit Monitor</button>
      )}
    </div>
  </section>
);

const MonitorDetails = ({ monitorId, onNavigate, onEditMonitor }) => {
  const { details, error, period, setPeriod, clearLogs, setMonitor } = useMonitorDetails(monitorId);
  const monitor = details?.monitor;
  const team = useMonitorShares(monitorId, Boolean(monitor?.canManageShares));
  const people = [team.owner, ...team.shares.map((share) => share.user)].filter(Boolean);

  return (
    <PageLayout
      current="monitors"
      onNavigate={onNavigate}
      title="Monitor Details"
      subtitle="Deep view for one monitored website"
    >
      {error && <div className="alert error">{error}</div>}
      {!monitor && !error && <p className="subtext">Loading monitor...</p>}

      {monitor && (
        <>
          <ClientPanel clientId={monitor.clientId} onOpenClients={() => onNavigate('clients')} />
          <MonitorHeader monitor={monitor} onEdit={() => onEditMonitor(monitor.id)} />
          <MonitorStats monitor={monitor} summary={details.summary} />
          <DayTimeline monitorId={monitor.id} bars={details.bars24h} />
          <ResponseTimeChart logs={details.logs} />
          <StatusCalendar logs={details.logs} />
          <LogsPanel
            logs={details.logs}
            period={period}
            onPeriodChange={setPeriod}
            canClear={monitor.canEdit}
            onClear={clearLogs}
          />
          {monitor.canManageShares && (
            <TeamAccessPanel
              monitorId={monitor.id}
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
