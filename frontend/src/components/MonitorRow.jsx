import React from 'react';

const BAR_CLASS = { UP: 'up', DOWN: 'down' };

const MonitorRow = ({ monitor, onOpen, onDelete }) => {
  const { avgResponse, bars, upCount, downCount, availability } = monitor.stats24h;
  return (
    <div className="monitor-row">
      <div className="monitor-main" onClick={onOpen} role="button" tabIndex={0}>
        <p className="monitor-title">{monitor.name || monitor.url}</p>
        <p className="monitor-meta">
          <a
            href={monitor.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            style={{ color: '#6e95ff', textDecoration: 'underline', wordBreak: 'break-all' }}
          >
            {monitor.url}
          </a>
        </p>
        <p className="monitor-meta">Every {monitor.intervalMinutes} min • Status: {monitor.currentStatus}</p>
        <p className="monitor-meta">Avg Response: {avgResponse === null ? 'N/A' : `${avgResponse} ms`}</p>
        <div className="mini-24h-wrap">
          <div className="mini-24h-bars">
            {bars.map((status, index) => (
              <span key={index} className={`mini-bar ${BAR_CLASS[status] || 'none'}`} />
            ))}
          </div>
          <p className="mini-24h-text">24h: {upCount} up / {downCount} down ({availability}%)</p>
        </div>
      </div>
      <div className="monitor-actions">
        <button className="btn small" type="button" onClick={onOpen}>Stats</button>
        {monitor.canDelete && (
          <button className="btn small danger" type="button" onClick={onDelete}>Delete</button>
        )}
      </div>
    </div>
  );
};

export default MonitorRow;
