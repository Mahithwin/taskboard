// One id per browser tab (sessionStorage, not localStorage), generated once
// and reused by both the WebSocket connection and every REST call. The
// server echoes this back on broadcasts as `sourceClientId` so the tab that
// made a change can recognize and ignore its own echo instead of
// double-applying it.
let cached = null;

export function getClientId() {
  if (typeof window === 'undefined') return '';
  if (cached) return cached;

  cached = sessionStorage.getItem('taskboard-client-id');
  if (!cached) {
    cached = crypto.randomUUID();
    sessionStorage.setItem('taskboard-client-id', cached);
  }
  return cached;
}
