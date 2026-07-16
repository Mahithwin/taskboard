import { Pool } from 'pg';

if (!process.env.DATABASE_URL) {
  console.warn(
    '\n[taskboard] DATABASE_URL is not set.\n' +
      "  - Make sure a file literally named '.env' (not '.env.txt') exists next to package.json.\n" +
      '  - It should contain: DATABASE_URL=postgres://postgres:postgres@localhost:5432/taskboard\n' +
      '  - Restart `npm run dev` after creating/editing it -- env vars only load at startup.\n'
  );
}

// Reuse a single pool across hot reloads in dev so we don't leak connections.
const globalForPg = globalThis;

export const pool =
  globalForPg.__pgPool ||
  new Pool({
    connectionString: process.env.DATABASE_URL,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPg.__pgPool = pool;
}
