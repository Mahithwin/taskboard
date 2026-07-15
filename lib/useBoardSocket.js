'use client';

import { useEffect, useRef, useState } from 'react';
import { getClientId } from './clientId';

// Manages a single WebSocket connection to /ws.
//
// - Reconnects with exponential backoff (capped at 10s) if the socket drops.
// - On every successful (re)connect it calls `onSyncNeeded`, which the board
//   uses to re-fetch the full card list from Postgres -- this is what makes
//   reconnects "re-sync to current state instead of showing stale data"
//   rather than just resuming the event stream where it left off.
// - `status` is one of 'connecting' | 'connected' | 'reconnecting', driven
//   straight off the socket's open/close events, for the UI indicator.
export function useBoardSocket({ onEvent, onPresence, onSyncNeeded }) {
  const [status, setStatus] = useState('connecting');
  const handlersRef = useRef({});
  handlersRef.current = { onEvent, onPresence, onSyncNeeded };

  useEffect(() => {
    const clientId = getClientId();
    let ws = null;
    let closedByEffect = false;
    let attempt = 0;
    let retryTimer = null;

    function connect() {
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      ws = new WebSocket(`${proto}://${window.location.host}/ws?clientId=${clientId}`);

      ws.onopen = () => {
        attempt = 0;
        setStatus('connected');
        handlersRef.current.onSyncNeeded?.();
      };

      ws.onmessage = (event) => {
        let data;
        try {
          data = JSON.parse(event.data);
        } catch {
          return;
        }
        if (data.type === 'presence') {
          handlersRef.current.onPresence?.(data.count);
        } else {
          handlersRef.current.onEvent?.(data);
        }
      };

      ws.onclose = () => {
        if (closedByEffect) return;
        setStatus('reconnecting');
        const delay = Math.min(1000 * 2 ** attempt, 10000);
        attempt += 1;
        retryTimer = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    connect();

    return () => {
      closedByEffect = true;
      clearTimeout(retryTimer);
      ws?.close();
    };
  }, []);

  return { status, clientId: getClientId() };
}
