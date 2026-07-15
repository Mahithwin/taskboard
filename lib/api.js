'use client';

import { getClientId } from './clientId';

async function request(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-client-id': getClientId(),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error || `Request failed with ${res.status}`);
    err.status = res.status;
    throw err;
  }

  return res.json();
}

export const api = {
  listCards: () => request('/api/cards'),
  createCard: (title, status) =>
    request('/api/cards', { method: 'POST', body: JSON.stringify({ title, status }) }),
  renameCard: (id, title) =>
    request(`/api/cards/${id}`, { method: 'PATCH', body: JSON.stringify({ title }) }),
  deleteCard: (id) => request(`/api/cards/${id}`, { method: 'DELETE' }),
  moveCard: (id, { status, beforeId, afterId }) =>
    request(`/api/cards/${id}/move`, {
      method: 'POST',
      body: JSON.stringify({ status, beforeId, afterId }),
    }),
};
