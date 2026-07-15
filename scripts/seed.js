require('dotenv').config();
const { randomUUID } = require('crypto');
const { Pool } = require('pg');

const SEED_CARDS = [
  { title: 'Design the cards table', status: 'todo', position: 1024 },
  { title: 'Set up the WebSocket server', status: 'todo', position: 2048 },
  { title: 'Add reconnect handling', status: 'todo', position: 3072 },
  { title: 'Card CRUD API', status: 'in_progress', position: 1024 },
  { title: 'Board UI layout', status: 'in_progress', position: 2048 },
  { title: 'Project scaffold', status: 'done', position: 1024 },
  { title: 'Postgres connection', status: 'done', position: 2048 },
];

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });

  const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM cards');
  if (rows[0].count > 0) {
    console.log(`Cards table already has ${rows[0].count} row(s), skipping seed.`);
    await pool.end();
    return;
  }

  for (const card of SEED_CARDS) {
    await pool.query(
      'INSERT INTO cards (id, title, status, position) VALUES ($1, $2, $3, $4)',
      [randomUUID(), card.title, card.status, card.position]
    );
  }

  console.log(`Seeded ${SEED_CARDS.length} cards.`);
  await pool.end();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
