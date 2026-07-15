import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

const VALID_STATUSES = ['todo', 'in_progress', 'done'];

// Rename and/or change status without reordering (status-only changes, e.g.
// from a non-drag control, land the card at the end of the new column).
// For drag-and-drop reordering use POST /api/cards/[id]/move instead, which
// also accepts a target position.
export async function PATCH(req, { params }) {
  const clientId = req.headers.get('x-client-id');
  const { id } = params;
  const body = await req.json().catch(() => ({}));

  const fields = [];
  const values = [];
  let i = 1;

  if (typeof body.title === 'string') {
    const title = body.title.trim();
    if (!title) {
      return NextResponse.json({ error: 'title cannot be empty' }, { status: 400 });
    }
    fields.push(`title = $${i++}`);
    values.push(title);
  }

  if (body.status !== undefined) {
    if (!VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: 'invalid status' }, { status: 400 });
    }
    fields.push(`status = $${i++}`);
    values.push(body.status);
  }

  if (fields.length === 0) {
    return NextResponse.json({ error: 'no fields to update' }, { status: 400 });
  }

  // Conflict handling: last-write-wins. Every update still bumps `version`
  // so it's easy to see a card changed underneath you; see README for the
  // full rationale and how to upgrade this to strict optimistic locking.
  fields.push('version = version + 1');
  fields.push('updated_at = now()');
  values.push(id);

  const { rows } = await pool.query(
    `UPDATE cards SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`,
    values
  );

  if (rows.length === 0) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  const card = rows[0];
  global.__broadcast?.({ type: 'card:updated', card }, clientId);
  return NextResponse.json(card);
}

export async function DELETE(req, { params }) {
  const clientId = req.headers.get('x-client-id');
  const { id } = params;

  const { rows } = await pool.query('DELETE FROM cards WHERE id = $1 RETURNING id', [id]);
  if (rows.length === 0) {
    return NextResponse.json({ error: 'not found' }, { status: 404 });
  }

  global.__broadcast?.({ type: 'card:deleted', id }, clientId);
  return NextResponse.json({ id });
}
