'use client';

import { useState, useRef, useEffect } from 'react';
import { Pencil, Trash2 } from 'lucide-react';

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
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [draft, setDraft] = useState(card.title);
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  function startEdit() {
    setConfirmingDelete(false);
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
      <span className="card-pin" aria-hidden="true" />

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

      {confirmingDelete ? (
        <div className="card-confirm">
          <span>Delete this card?</span>
          <div className="card-confirm-actions">
            <button
              type="button"
              className="card-confirm-btn yes"
              onClick={() => onDelete(card.id)}
            >
              Delete
            </button>
            <button
              type="button"
              className="card-confirm-btn no"
              onClick={() => setConfirmingDelete(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        !editing && (
          <div className="card-actions">
            <button
              type="button"
              className="card-icon-btn"
              onClick={startEdit}
              aria-label="Rename card"
              title="Rename"
            >
              <Pencil size={13} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="card-icon-btn danger"
              onClick={() => setConfirmingDelete(true)}
              aria-label="Delete card"
              title="Delete"
            >
              <Trash2 size={13} strokeWidth={2} />
            </button>
          </div>
        )
      )}
    </div>
  );
}
