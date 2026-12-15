import React, { useEffect, useState } from 'react';
import { formatDateTime } from '../../utils/format';
import StatusBadge from '../StatusBadge';

const PAGE_SIZE = 10;

const Pagination = ({ page, pageCount, onChange }) => (
  <div className="pagination" style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
    <button type="button" className="btn ghost" disabled={page === 1} onClick={() => onChange(1)}>First</button>
    <button type="button" className="btn ghost" disabled={page === 1} onClick={() => onChange(page - 1)}>Prev</button>
    <span>Page {page} of {pageCount}</span>
    <button type="button" className="btn ghost" disabled={page === pageCount} onClick={() => onChange(page + 1)}>Next</button>
    <button type="button" className="btn ghost" disabled={page === pageCount} onClick={() => onChange(pageCount)}>Last</button>
  </div>
);

const LogsPanel = ({ logs, period, onPeriodChange, canClear, onClear }) => {
  const [dates, setDates] = useState(period);
  const [page, setPage] = useState(1);
  const pageCount = Math.ceil(logs.length / PAGE_SIZE);
  const visibleLogs = logs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [logs]);

  const handleChange = (e) => setDates({ ...dates, [e.target.name]: e.target.value });

  const resetDates = () => {
    const noDates = { fromDate: '', toDate: '' };
    setDates(noDates);
    onPeriodChange(noDates);
  };

  const confirmClear = () => {
    if (window.confirm('Clear all logs for this monitor? This cannot be undone.')) onClear();
  };

  return (
    <section className="panel">
      <div className="panel-head split">
        <h2>Monitor Logs</h2>
        {canClear && (
          <button type="button" className="btn danger" onClick={confirmClear}>Clear Logs</button>
        )}
      </div>

      <div className="logs-filter-row">
        <div className="form-row">
          <label htmlFor="fromDate">From Date</label>
          <input id="fromDate" name="fromDate" type="date" value={dates.fromDate} onChange={handleChange} />
        </div>
        <div className="form-row">
          <label htmlFor="toDate">To Date</label>
          <input id="toDate" name="toDate" type="date" value={dates.toDate} onChange={handleChange} />
        </div>
        <div className="monitor-actions">
          <button type="button" className="btn primary" onClick={() => onPeriodChange({ ...dates })}>Apply Filter</button>
          <button type="button" className="btn ghost" onClick={resetDates}>Reset</button>
        </div>
      </div>

      {logs.length === 0 ? (
        <p className="subtext">No logs found for the selected range.</p>
      ) : (
        <div className="logs-table-wrap">
          <table className="logs-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Status</th>
                <th>Error Message</th>
              </tr>
            </thead>
            <tbody>
              {visibleLogs.map((log) => (
                <tr key={log.id}>
                  <td>{formatDateTime(log.checkedAt)}</td>
                  <td><StatusBadge status={log.status} /></td>
                  <td>{log.error || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {pageCount > 1 && <Pagination page={page} pageCount={pageCount} onChange={setPage} />}
        </div>
      )}
    </section>
  );
};

export default LogsPanel;
