import { pool } from '@/lib/db';
import Board from '@/components/Board';

// Always hit the DB for fresh data instead of using a cached/static render.
export const dynamic = 'force-dynamic';

async function getInitialCards() {
  const { rows } = await pool.query('SELECT * FROM cards ORDER BY status, position ASC');
  return rows;
}

export default async function Home() {
  const cards = await getInitialCards();
  return <Board initialCards={cards} />;
}
