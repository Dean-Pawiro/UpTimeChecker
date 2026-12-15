import React, { useState } from 'react';
import { deleteMonitor } from '../api/monitors';
import MonitorForm from '../components/MonitorForm';
import MonitorRow from '../components/MonitorRow';
import PageLayout from '../components/PageLayout';
import { useMonitors } from '../hooks/useMonitors';

const SORT_VALUES = {
  name: (monitor) => monitor.name || '',
  status: (monitor) => monitor.currentStatus || '',
};

const filterAndSort = (monitors, query, sortField, sortOrder) => {
  const search = query.trim().toLowerCase();
  const valueOf = SORT_VALUES[sortField];
  const direction = sortOrder === 'asc' ? 1 : -1;
  return monitors
    .filter((monitor) => `${monitor.name || ''}\n${monitor.url}`.toLowerCase().includes(search))
    .sort((a, b) => direction * valueOf(a).localeCompare(valueOf(b)));
};

const MonitorsPage = ({ editMonitorId, onNavigate, onOpenMonitor }) => {
  const { monitors, error: loadError, reload } = useMonitors();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [sortField, setSortField] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  const editing = monitors.find((monitor) => monitor.id === editMonitorId);
  const visible = filterAndSort(monitors, query, sortField, sortOrder);

  const closeForm = () => {
    setAdding(false);
    if (editMonitorId) onNavigate('monitors');
  };

  const handleSaved = (monitor) => {
    if (editing) {
      onOpenMonitor(monitor.id);
      return;
    }
    closeForm();
    reload();
  };

  const handleDelete = async (monitor) => {
    const question = `Delete "${monitor.name || monitor.url}" with all its logs? This cannot be undone.`;
    if (!window.confirm(question)) return;
    setError('');
    try {
      await deleteMonitor(monitor.id);
      if (monitor.id === editMonitorId) closeForm();
      await reload();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <PageLayout current="monitors" onNavigate={onNavigate} title="Monitors" subtitle="Manage websites and intervals">
      {(error || loadError) && <div className="alert error">{error || loadError}</div>}

      <section className="panel">
        <div className="panel-head split">
          <h2>{editing ? 'Edit Monitor' : 'Add Monitor'}</h2>
          {!editing && !adding && (
            <button className="btn primary" type="button" onClick={() => setAdding(true)}>Add +</button>
          )}
        </div>
        {(editing || adding) && (
          <MonitorForm
            key={editing?.id}
            monitor={editing}
            onSaved={handleSaved}
            onCancel={closeForm}
          />
        )}
      </section>

      <section className="panel">
        <div className="panel-head split">
          <h2>Website List ({visible.length})</h2>
          <div className="sort-controls">
            <input className="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or URL" />
            <label style={{ fontSize: 14 }}>
              Sort by:
              <select className="sort-select" value={sortField} onChange={(e) => setSortField(e.target.value)}>
                <option value="name">Name</option>
                <option value="status">Status</option>
              </select>
            </label>
            <button
              className="sort-btn"
              type="button"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
            >
              {sortOrder === 'asc' ? '↑' : '↓'}
            </button>
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="empty">No matching monitors.</p>
        ) : (
          <div className="monitor-table">
            {visible.map((monitor) => (
              <MonitorRow
                key={monitor.id}
                monitor={monitor}
                onOpen={() => onOpenMonitor(monitor.id)}
                onDelete={() => handleDelete(monitor)}
              />
            ))}
          </div>
        )}
      </section>
    </PageLayout>
  );
};

export default MonitorsPage;
