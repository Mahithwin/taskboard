'use client';

import { useState, useRef, useEffect } from 'react';

export default function CardItem({
  card,
  isDragging,
  onDragStart,
  onDragEnd,
  onDragOverCard,
  onRename,
  onDelete,
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(card.title);
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  function startEdit() {
    setDraft(card.title);
    setEditing(true);
  }

  function commit() {
    const trimmed = draft.trim();
    setEditing(false);
    if (trimmed && trimmed !== card.title) {
      onRename(card.id, trimmed);
    }
  }

  function cancel() {
    setDraft(card.title);
    setEditing(false);
  }

  return (
    <div
      className={`card${isDragging ? ' card-dragging' : ''}`}
      draggable={!editing}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        onDragStart(card.id);
      }}
      onDragEnd={onDragEnd}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const rect = e.currentTarget.getBoundingClientRect();
        const isAfter = e.clientY - rect.top > rect.height / 2;
        onDragOverCard(card, isAfter);
      }}
    >
      {editing ? (
        <input
          ref={inputRef}
          className="card-title-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') cancel();
          }}
        />
      ) : (
        <p className="card-title" onDoubleClick={startEdit} title="Double-click to rename">
          {card.title}
        </p>
      )}

      <div className="card-actions">
        <button type="button" className="card-action" onClick={startEdit} aria-label="Rename card">
          Rename
        </button>
        <button
          type="button"
          className="card-action card-action-danger"
          onClick={() => onDelete(card.id)}
          aria-label="Delete card"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
