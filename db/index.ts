import { Pool, types } from 'pg';
import { attachDatabasePool } from '@vercel/functions';
import { SqlStore } from './store';

// These bigint columns hold bounded counters and epoch milliseconds.
types.setTypeParser(types.builtins.INT8, Number);
let store: SqlStore | undefined;
export function getStore() {
  if (store) return store;
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured.');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10000 });
  attachDatabasePool(pool);
  pool.on('error', () => console.error('Database pool connection failed.'));
  store = new SqlStore((sql, values) => pool.query(sql, values), async statements => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const statement of statements) await client.query(statement.sql, statement.values);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  });
  return store;
}
