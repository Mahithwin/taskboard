'use client';

import { Users } from 'lucide-react';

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
        <Users size={13} strokeWidth={2.25} />
        {presenceCount} online
      </span>
    </div>
  );
}
