import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

if (!process.env.DATABASE_URL_UNPOOLED) throw new Error('Set DATABASE_URL_UNPOOLED before applying migrations.');
const pool = new Pool({ connectionString: process.env.DATABASE_URL_UNPOOLED });
try {
  await migrate(drizzle(pool), { migrationsFolder: './drizzle' });
  console.log('Postgres migrations applied.');
} finally { await pool.end(); }
