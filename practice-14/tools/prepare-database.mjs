import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  throw new Error('Для подготовки базы требуется DATABASE_URL.');
}

const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 5000 });

try {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(14001)');
    const {
      rows: [{ categories, tasks }],
    } = await client.query(
      "SELECT to_regclass('public.categories') AS categories, to_regclass('public.tasks') AS tasks",
    );
    if (Boolean(categories) !== Boolean(tasks)) {
      throw new Error('Учебная схема неполная. Используйте отдельную пустую базу.');
    }
    if (!categories) {
      const schema = await readFile(new URL('../sql/01_schema.sql', import.meta.url), 'utf8');
      const seed = await readFile(new URL('../sql/02_seed.sql', import.meta.url), 'utf8');
      await client.query(schema);
      await client.query(seed);
    }
    await client.query('COMMIT');
    console.log(
      categories
        ? 'Учебная схема уже существует.'
        : 'Схема и исходные данные PostgreSQL подготовлены.',
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
