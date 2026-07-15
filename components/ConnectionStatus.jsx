'use client';

const LABELS = {
  connected: 'Connected',
  reconnecting: 'Reconnecting…',
  connecting: 'Connecting…',
};

export default function ConnectionStatus({ status, presenceCount }) {
  return (
    <div className="status-cluster">
      <span className={`status-pill status-${status}`}>
        <span className="status-dot" />
        {LABELS[status] || 'Connecting…'}
      </span>
      <span className="presence-pill">
        👥 {presenceCount} online
      </span>
    </div>
  );
}
