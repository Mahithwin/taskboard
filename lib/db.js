import { Pool } from 'pg';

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
