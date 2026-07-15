'use client';

import { useState } from 'react';
import CardItem from './CardItem';

function AddCardForm({ onAdd }) {
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);

  function submit(e) {
    e.preventDefault();
    const title = value.trim();
    if (!title) return;
    onAdd(title);
    setValue('');
  }

  if (!open) {
    return (
      <button type="button" className="add-card-toggle" onClick={() => setOpen(true)}>
        + Add card
      </button>
    );
  }

  return (
    <form className="add-card-form" onSubmit={submit}>
      <textarea
        autoFocus
        rows={2}
        placeholder="Enter a title…"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            submit(e);
          }
          if (e.key === 'Escape') {
            setOpen(false);
            setValue('');
          }
        }}
      />
      <div className="add-card-form-actions">
        <button type="submit" className="btn-primary">
          Add card
        </button>
        <button
          type="button"
          className="btn-plain"
          onClick={() => {
            setOpen(false);
            setValue('');
          }}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function Column({
  status,
  title,
  cards,
  draggingId,
  onAddCard,
  onRename,
  onDelete,
  onDragStart,
  onDragEnd,
  onDragOverCard,
  onDragOverColumn,
  onDrop,
}) {
  return (
    <section className="column">
      <header className="column-header">
        <h2>{title}</h2>
        <span className="column-count">{cards.length}</span>
      </header>

      <div
        className="column-body"
        onDragOver={(e) => {
          e.preventDefault();
          if (e.target === e.currentTarget) onDragOverColumn(status);
        }}
        onDrop={(e) => {
          e.preventDefault();
          onDrop();
        }}
      >
        {cards.map((card) => (
          <CardItem
            key={card.id}
            card={card}
            isDragging={card.id === draggingId}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDragOverCard={(hoveredCard, isAfter) => onDragOverCard(status, hoveredCard, isAfter)}
            onRename={onRename}
            onDelete={onDelete}
          />
        ))}

        <AddCardForm onAdd={(title) => onAddCard(status, title)} />
      </div>
    </section>
  );
}
