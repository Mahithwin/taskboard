import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

const VALID_STATUSES = ['todo', 'in_progress', 'done'];

// Moves a card to a new column and/or a new position within a column.
//
// Ordering uses fractional indexing: the caller tells us which card the
// dropped card should land right after (`afterId`) and right before
// (`beforeId`) in the *destination* column (either may be null at the
// ends). We take the midpoint of their positions. This means reordering
// only ever writes the single moved row -- no renumbering the rest of the
// column, and no risk of races with concurrent moves of other cards.
export async function POST(req, { params }) {
  const clientId = req.headers.get('x-client-id');
  const { id } = params;
  const body = await req.json().catch(() => ({}));
  const { status, beforeId = null, afterId = null } = body;

  if (!VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: 'invalid status' }, { status: 400 });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let beforePos = null;
    let afterPos = null;

    if (beforeId) {
      const r = await client.query('SELECT position FROM cards WHERE id = $1', [beforeId]);
      beforePos = r.rows[0]?.position ?? null;
    }
    if (afterId) {
      const r = await client.query('SELECT position FROM cards WHERE id = $1', [afterId]);
      afterPos = r.rows[0]?.position ?? null;
    }

    let newPosition;
    if (beforePos !== null && afterPos !== null) {
      newPosition = (Number(beforePos) + Number(afterPos)) / 2;
    } else if (beforePos !== null) {
      newPosition = Number(beforePos) + 1024; // dropped at the end
    } else if (afterPos !== null) {
      newPosition = Number(afterPos) / 2; // dropped at the start
    } else {
      newPosition = 1024; // empty column
    }

    const { rows } = await client.query(
      `UPDATE cards
       SET status = $1, position = $2, version = version + 1, updated_at = now()
       WHERE id = $3
       RETURNING *`,
      [status, newPosition, id]
    );

    if (rows.length === 0) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'not found' }, { status: 404 });
    }

    await client.query('COMMIT');

    const card = rows[0];
    global.__broadcast?.({ type: 'card:updated', card }, clientId);
    return NextResponse.json(card);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
