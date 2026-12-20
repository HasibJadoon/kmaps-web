// GET /wv/library: every stored work in one light answer — never cut at a page of 100, arcs left out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Router } from '../../shared/src/router';
import { sourceRoutes } from '../src/routes/sources';
import type { WorldviewEnv } from '../src/env';

const works = Array.from({ length: 250 }, (_, i) => ({ id: `src-${i}`, title: `Work ${i}`, source_type: i % 2 ? 'book' : 'video' }));
let seen = '';
const db = {
  prepare: (sql: string) => { seen = sql; return { bind: () => ({ all: async () => ({ results: works }) }), all: async () => ({ results: works }) }; },
} as unknown as D1Database;

test('the library index holds every work, labelled, and asks D1 to leave arcs out', async () => {
  const router = new Router<WorldviewEnv>();
  sourceRoutes(router);
  const res = await router.handle(new Request('https://x/wv/library'), { DB_WV: db } as WorldviewEnv);
  const body = await res.json() as { ok: boolean; data: { total: number; sources: Array<{ id: string; source_type_label?: string }> } };
  assert.equal(body.ok, true);
  assert.equal(body.data.total, 250);
  assert.equal(body.data.sources.length, 250);
  assert.ok(body.data.sources[1].source_type_label);
  assert.match(seen, /source_type, ''\) <> 'arc'/);
  assert.doesNotMatch(seen, /LIMIT/);
});
