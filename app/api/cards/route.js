import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { pool } from '@/lib/db';

const VALID_STATUSES = ['todo', 'in_progress', 'done'];

export async function GET() {
  const { rows } = await pool.query('SELECT * FROM cards ORDER BY status, position ASC');
  return NextResponse.json(rows);
}

export async function POST(req) {
  const clientId = req.headers.get('x-client-id');
  const body = await req.json().catch(() => ({}));
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const status = body.status === undefined ? 'todo' : body.status;

  if (!title) {
    return NextResponse.json({ error: 'title is required' }, { status: 400 });
  }
  if (!VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: 'invalid status' }, { status: 400 });
  }

  // New cards go to the end of the column.
  const { rows: maxRows } = await pool.query(
    'SELECT COALESCE(MAX(position), 0) AS max FROM cards WHERE status = $1',
    [status]
  );
  const position = Number(maxRows[0].max) + 1024;

  const { rows } = await pool.query(
    `INSERT INTO cards (id, title, status, position)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [randomUUID(), title, status, position]
  );

  const card = rows[0];
  global.__broadcast?.({ type: 'card:created', card }, clientId);
  return NextResponse.json(card, { status: 201 });
}
