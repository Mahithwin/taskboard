'use client';

import { useCallback, useRef, useState } from 'react';
import Column from './Column';
import ConnectionStatus from './ConnectionStatus';
import { api } from '../lib/api';
import { useBoardSocket } from '../lib/useBoardSocket';

const COLUMNS = [
  { status: 'todo', title: 'To Do' },
  { status: 'in_progress', title: 'In Progress' },
  { status: 'done', title: 'Done' },
];

function sortCards(cards) {
  return [...cards].sort((a, b) => a.position - b.position);
}

export default function Board({ initialCards }) {
  const [cards, setCards] = useState(initialCards);
  const [presenceCount, setPresenceCount] = useState(1);
  const [draggingId, setDraggingId] = useState(null);
  const dropTargetRef = useRef(null); // { status, beforeId, afterId } -- doesn't need to trigger renders

  const applyCreated = useCallback((card) => {
    setCards((prev) => (prev.some((c) => c.id === card.id) ? prev : [...prev, card]));
  }, []);

  const applyUpdated = useCallback((card) => {
    setCards((prev) => {
      const exists = prev.some((c) => c.id === card.id);
      return exists ? prev.map((c) => (c.id === card.id ? card : c)) : [...prev, card];
    });
  }, []);

  const applyDeleted = useCallback((id) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const resync = useCallback(async () => {
    try {
      const fresh = await api.listCards();
      setCards(fresh);
    } catch (err) {
      console.error('Failed to resync board:', err);
    }
  }, []);

  const { status, clientId } = useBoardSocket({
    onSyncNeeded: resync,
    onPresence: setPresenceCount,
    onEvent: (event) => {
      // Ignore echoes of our own writes -- we already applied them
      // optimistically / from the REST response.
      if (event.sourceClientId && event.sourceClientId === clientId) return;

      if (event.type === 'card:created') applyCreated(event.card);
      else if (event.type === 'card:updated') applyUpdated(event.card);
      else if (event.type === 'card:deleted') applyDeleted(event.id);
    },
  });

  const handleAddCard = useCallback(
    async (status, title) => {
      try {
        const card = await api.createCard(title, status);
        applyCreated(card);
      } catch (err) {
        console.error('Failed to add card:', err);
      }
    },
    [applyCreated]
  );

  const handleRename = useCallback(
    async (id, title) => {
      try {
        const card = await api.renameCard(id, title);
        applyUpdated(card);
      } catch (err) {
        console.error('Failed to rename card:', err);
      }
    },
    [applyUpdated]
  );

  const handleDelete = useCallback(
    async (id) => {
      const previous = cards;
      applyDeleted(id); // optimistic
      try {
        await api.deleteCard(id);
      } catch (err) {
        console.error('Failed to delete card:', err);
        setCards(previous); // revert
      }
    },
    [cards, applyDeleted]
  );

  const handleDragStart = useCallback((id) => {
    setDraggingId(id);
  }, []);

  const handleDragEnd = useCallback(() => {
    setDraggingId(null);
    dropTargetRef.current = null;
  }, []);

  const columnCardsExcludingDragged = useCallback(
    (status) => sortCards(cards.filter((c) => c.status === status && c.id !== draggingId)),
    [cards, draggingId]
  );

  const handleDragOverCard = useCallback(
    (status, hoveredCard, isAfter) => {
      const colCards = columnCardsExcludingDragged(status);
      const idx = colCards.findIndex((c) => c.id === hoveredCard.id);
      if (idx === -1) return;

      if (!isAfter) {
        dropTargetRef.current = {
          status,
          beforeId: colCards[idx - 1]?.id ?? null,
          afterId: hoveredCard.id,
        };
      } else {
        dropTargetRef.current = {
          status,
          beforeId: hoveredCard.id,
          afterId: colCards[idx + 1]?.id ?? null,
        };
      }
    },
    [columnCardsExcludingDragged]
  );

  const handleDragOverColumn = useCallback(
    (status) => {
      const colCards = columnCardsExcludingDragged(status);
      const last = colCards[colCards.length - 1];
      dropTargetRef.current = { status, beforeId: last?.id ?? null, afterId: null };
    },
    [columnCardsExcludingDragged]
  );

  const handleDrop = useCallback(async () => {
    const id = draggingId;
    const target = dropTargetRef.current;
    setDraggingId(null);
    dropTargetRef.current = null;

    if (!id || !target) return;

    const original = cards.find((c) => c.id === id);
    if (!original) return;

    // Optimistic: move the card into its new column right away so the drag
    // feels instant; the exact position gets reconciled once the server
    // responds with the authoritative row.
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, status: target.status } : c)));

    try {
      const card = await api.moveCard(id, target);
      applyUpdated(card);
    } catch (err) {
      console.error('Failed to move card:', err);
      resync();
    }
  }, [draggingId, cards, applyUpdated, resync]);

  return (
    <div className="board-page">
      <header className="board-header">
        <div>
          <span className="board-eyebrow">Shared board · Live</span>
          <h1>Real-Time Task Board</h1>
          <p className="board-subtitle">Every change syncs instantly, across every open window.</p>
        </div>
        <ConnectionStatus status={status} presenceCount={presenceCount} />
      </header>

      <div className="board-columns">
        {COLUMNS.map((col) => (
          <Column
            key={col.status}
            status={col.status}
            title={col.title}
            cards={sortCards(cards.filter((c) => c.status === col.status))}
            draggingId={draggingId}
            onAddCard={handleAddCard}
            onRename={handleRename}
            onDelete={handleDelete}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragOverCard={handleDragOverCard}
            onDragOverColumn={handleDragOverColumn}
            onDrop={handleDrop}
          />
        ))}
      </div>
    </div>
  );
}
