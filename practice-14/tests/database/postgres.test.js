import assert from 'node:assert/strict';
import test from 'node:test';
import { createPool } from '../../src/db.js';
import { createApp } from '../../src/app.js';
import { createPostgresStore } from '../../src/store.js';
import { request, startServer } from '../support/http.js';

test('CRUD работает на отдельной учебной базе PostgreSQL', async () => {
  const connectionString = process.env.DATABASE_URL?.trim();
  assert.ok(connectionString, 'Для test:db требуется локальный DATABASE_URL.');

  const pool = createPool(connectionString);
  const store = createPostgresStore(pool);
  try {
    assert.equal(await store.ping(), true);
    await store.reset();
    assert.equal((await store.listTasks()).length, 12);

    const created = await store.createTask({
      title: 'Проверка качества',
      priority: 'high',
      categoryId: 2,
    });
    assert.ok(created.id > 34);
    assert.deepEqual(await store.getTask(created.id), created);

    const updated = await store.updateTask(created.id, { completed: true });
    assert.equal(updated.completed, true);
    assert.equal(await store.deleteTask(created.id), true);
    assert.equal(await store.getTask(created.id), null);
  } finally {
    try {
      await store.reset();
    } finally {
      await pool.end();
    }
  }
});

test('HTTP POST и PATCH действительно изменяют строки PostgreSQL', async () => {
  const connectionString = process.env.DATABASE_URL?.trim();
  assert.ok(connectionString, 'Для test:db требуется отдельный DATABASE_URL.');
  const pool = createPool(connectionString);
  const store = createPostgresStore(pool);
  const api = await startServer(createApp({ store }));
  let id;
  try {
    const send = (path, method, value) =>
      request(api.origin, path, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(value),
      });
    const created = await send('/api/tasks', 'POST', {
      title: 'Проверка HTTP → PostgreSQL',
      priority: 'high',
      categoryId: 2,
    });
    assert.equal(created.response.status, 201);
    id = created.body.data.id;
    assert.equal(created.response.headers.get('location'), '/api/tasks/' + id);
    const updated = await send('/api/tasks/' + id, 'PATCH', { completed: true });
    assert.equal(updated.response.status, 200);
    const result = await pool.query(
      'SELECT title, completed, category_id FROM public.tasks WHERE id = $1',
      [id],
    );
    assert.deepEqual(result.rows, [
      { title: 'Проверка HTTP → PostgreSQL', completed: true, category_id: 2 },
    ]);
    assert.equal(
      (await request(api.origin, '/api/tasks/' + id, { method: 'DELETE' })).response.status,
      204,
    );
    assert.equal((await pool.query('SELECT id FROM public.tasks WHERE id = $1', [id])).rowCount, 0);
  } finally {
    try {
      if (id) {
        await pool.query('DELETE FROM public.tasks WHERE id = $1', [id]);
      }
    } finally {
      try {
        await api.close();
      } finally {
        await pool.end();
      }
    }
  }
});
