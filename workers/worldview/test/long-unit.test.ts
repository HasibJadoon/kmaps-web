// D1 refuses a query with more than 100 bound values; a long talk has more passages than that.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { queryIn } from '../src/routes/arcs';

test('a long list of ids is asked for in runs D1 accepts, and every row comes back once', async () => {
  const sizes: number[] = [];
  const db = {
    prepare: (sql: string) => ({
      bind: (...ids: string[]) => ({
        all: async () => {
          assert.ok(ids.length <= 100, `${ids.length} bound values`);
          assert.equal((sql.match(/\?/g) ?? []).length, ids.length);
          sizes.push(ids.length);
          return { results: ids.map((id) => ({ id })) };
        },
      }),
    }),
  } as unknown as D1Database;
  const ids = Array.from({ length: 158 }, (_, i) => `b${i}`);
  const rows = await queryIn<{ id: string }>(db, ids, (holes) => `SELECT id FROM t WHERE id IN (${holes})`);
  assert.deepEqual(rows.map((r) => r.id), ids);
  assert.deepEqual(sizes, [90, 68]);
  assert.deepEqual(await queryIn(db, [], (h) => h), []);
});
