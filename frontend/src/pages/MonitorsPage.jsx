import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { deleteMonitor } from '../api/monitors';
import MonitorForm from '../components/MonitorForm';
import MonitorRow from '../components/MonitorRow';
import PageLayout from '../components/PageLayout';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import ErrorMessage from '../components/ui/ErrorMessage';
import Icon from '../components/ui/Icon';
import Loading from '../components/ui/Loading';
import { useToast } from '../context/ToastContext';
import { useMonitors } from '../hooks/useMonitors';

const nameOf = (monitor) => monitor.name || monitor.url;

const SORT_VALUES = {
  name: nameOf,
  status: (monitor) => monitor.currentStatus,
};

const filterAndSort = (monitors, query, sortField, sortOrder) => {
  const search = query.trim().toLowerCase();
  const valueOf = SORT_VALUES[sortField];
  const direction = sortOrder === 'asc' ? 1 : -1;
  return monitors
    .filter((monitor) => `${monitor.name || ''}\n${monitor.url}`.toLowerCase().includes(search))
    .sort((a, b) => direction * valueOf(a).localeCompare(valueOf(b)));
};

// With an `id` the form to edit that monitor is open.
const MonitorsPage = ({ id }) => {
  const navigate = useNavigate();
  const showToast = useToast();
  const { monitors, error, reload } = useMonitors();
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [query, setQuery] = useState('');
  const [sortField, setSortField] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  const editing = monitors?.find((monitor) => monitor.id === id && monitor.canEdit);
  const visible = filterAndSort(monitors || [], query, sortField, sortOrder);

  const handleAdded = (monitor) => {
    setAdding(false);
    showToast(`${nameOf(monitor)} added`);
    reload();
  };

  const handleUpdated = (monitor) => {
    showToast(`${nameOf(monitor)} saved`);
    navigate(`/monitors/${monitor.id}`);
  };

  const handleDelete = async () => {
    await deleteMonitor(deleting.id);
    showToast(`${nameOf(deleting)} deleted`);
    setDeleting(null);
    if (deleting.id === id) navigate('/monitors');
    await reload();
  };

  return (
    <PageLayout
      title="Monitors"
      subtitle="The websites that are checked"
      actions={!editing && !adding && (
        <button className="btn primary" type="button" onClick={() => setAdding(true)}>Add monitor</button>
      )}
    >
      <ErrorMessage message={error} onRetry={reload} />
      {monitors && id && !editing && <ErrorMessage message="This monitor does not exist, or you cannot edit it." />}

      {editing && (
        <section className="panel">
          <div className="panel-head"><h2>Edit {nameOf(editing)}</h2></div>
          <MonitorForm monitor={editing} onSaved={handleUpdated} onCancel={() => navigate(`/monitors/${id}`)} />
        </section>
      )}
      {adding && !editing && (
        <section className="panel">
          <div className="panel-head"><h2>Add monitor</h2></div>
          <MonitorForm onSaved={handleAdded} onCancel={() => setAdding(false)} />
        </section>
      )}

      <section className="panel">
        <div className="panel-head">
          <h2>Websites{monitors && ` (${visible.length})`}</h2>
          <div className="toolbar">
            <input className="input search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search by name or URL" />
            <select className="input" value={sortField} onChange={(e) => setSortField(e.target.value)} aria-label="Sort by">
              <option value="name">Sort by name</option>
              <option value="status">Sort by status</option>
            </select>
            <button
              className="btn icon"
              type="button"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              aria-label={sortOrder === 'asc' ? 'Sorted A to Z. Change to Z to A' : 'Sorted Z to A. Change to A to Z'}
            >
              <Icon name={sortOrder === 'asc' ? 'arrowUp' : 'arrowDown'} />
            </button>
          </div>
        </div>

        {!monitors && !error && <Loading label="Loading monitors..." />}
        {monitors && visible.length === 0 && (
          <p className="empty">{monitors.length === 0 ? 'No monitors yet. Add your first website.' : 'No monitor matches your search'}</p>
        )}
        <div className="rows">
          {visible.map((monitor) => (
            <MonitorRow key={monitor.id} monitor={monitor} onDelete={() => setDeleting(monitor)} />
          ))}
        </div>
      </section>

      {deleting && (
        <ConfirmDialog title={`Delete ${nameOf(deleting)}?`} confirmLabel="Delete monitor" onConfirm={handleDelete} onClose={() => setDeleting(null)}>
          <p>The monitor is deleted with all its logs and alerts.</p>
        </ConfirmDialog>
      )}
    </PageLayout>
  );
};

export default MonitorsPage;
