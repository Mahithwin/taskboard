-- Enables gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS cards (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('todo', 'in_progress', 'done')),
  -- Fractional index: cards in a column are ordered by position ASC.
  -- Reordering only touches the moved row (see /api/cards/[id]/move).
  position    DOUBLE PRECISION NOT NULL,
  -- Bumped on every update. Used for last-write-wins auditing / optional
  -- optimistic-concurrency checks. See README "Conflict handling".
  version     INTEGER NOT NULL DEFAULT 1,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cards_status_position ON cards (status, position);
