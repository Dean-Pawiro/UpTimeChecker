import React, { useEffect, useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { formatDateTime } from '../../utils/format';
import StatusBadge from '../StatusBadge';
import ConfirmDialog from '../ui/ConfirmDialog';
import TextField from '../ui/TextField';

const PAGE_SIZE = 10;

const Pagination = ({ page, pageCount, onChange }) => (
  <nav className="pagination" aria-label="Pages of checks">
    <button type="button" className="btn" disabled={page === 1} onClick={() => onChange(1)}>First</button>
    <button type="button" className="btn" disabled={page === 1} onClick={() => onChange(page - 1)}>Previous</button>
    <span>Page {page} of {pageCount}</span>
    <button type="button" className="btn" disabled={page === pageCount} onClick={() => onChange(page + 1)}>Next</button>
    <button type="button" className="btn" disabled={page === pageCount} onClick={() => onChange(pageCount)}>Last</button>
  </nav>
);

const LogsPanel = ({ logs, period, onPeriodChange, canClear, onClear }) => {
  const showToast = useToast();
  const [dates, setDates] = useState(period);
  const [page, setPage] = useState(1);
  const [confirming, setConfirming] = useState(false);
  const pageCount = Math.ceil(logs.length / PAGE_SIZE);
  const visibleLogs = logs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [logs]);

  const handleChange = (e) => setDates({ ...dates, [e.target.name]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    onPeriodChange({ ...dates });
  };

  const resetDates = () => {
    const noDates = { fromDate: '', toDate: '' };
    setDates(noDates);
    onPeriodChange(noDates);
  };

  const handleClear = async () => {
    await onClear();
    setConfirming(false);
    showToast('All checks deleted');
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Checks</h2>
        {canClear && logs.length > 0 && (
          <button type="button" className="btn danger" onClick={() => setConfirming(true)}>Delete all checks</button>
        )}
      </div>

      <form className="filters" onSubmit={handleSubmit}>
        <TextField id="fromDate" name="fromDate" label="From" type="date" value={dates.fromDate} onChange={handleChange} />
        <TextField id="toDate" name="toDate" label="To" type="date" value={dates.toDate} onChange={handleChange} />
        <div className="actions">
          <button type="submit" className="btn primary">Show period</button>
          <button type="button" className="btn" onClick={resetDates}>This month</button>
        </div>
      </form>

      {logs.length === 0 ? (
        <p className="empty">No checks in this period.</p>
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Status</th>
                  <th>Response</th>
                  <th>Message</th>
                </tr>
              </thead>
              <tbody>
                {visibleLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="time">{formatDateTime(log.checkedAt)}</td>
                    <td><StatusBadge status={log.status} /></td>
                    <td className="time">{log.responseTimeMs === null ? '-' : `${log.responseTimeMs} ms`}</td>
                    <td>{log.error || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pageCount > 1 && <Pagination page={page} pageCount={pageCount} onChange={setPage} />}
        </>
      )}

      {confirming && (
        <ConfirmDialog title="Delete all checks?" confirmLabel="Delete all checks" onConfirm={handleClear} onClose={() => setConfirming(false)}>
          <p>Every check of this monitor is deleted, also outside the period shown. The uptime figures start again from zero.</p>
        </ConfirmDialog>
      )}
    </section>
  );
};

export default LogsPanel;
