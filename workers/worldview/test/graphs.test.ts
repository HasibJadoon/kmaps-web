// GET /wv/graphs: the list of graphs is rows of wv_graph_projections (projection_type 'island'), not a list in code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Router } from '../../shared/src/router';
import { graphRoutes } from '../src/routes/graphs';
import type { WorldviewEnv } from '../src/env';

const islands = [
  { id: 'al-rum', title: 'al-Rūm', prefix: 'wv_node_qs30_2_6_' },
  { id: 'quran-text', title: 'Shoemaker', prefix: 'wvn-qth-' },
];
const db = {
  prepare: (sql: string) => ({
    bind: (...args: unknown[]) => ({
      all: async () => ({ results: sql.includes('wv_graph_projections') ? islands : [] }),
      first: async () => ({ n: String(args[0]).startsWith('wvn-qth-') ? 112 : 3 }),
    }),
    all: async () => ({ results: sql.includes('wv_graph_projections') ? islands : [] }),
  }),
} as unknown as D1Database;

test('the graph list is the island rows, in their order, with counts', async () => {
  const router = new Router<WorldviewEnv>();
  graphRoutes(router);
  const res = await router.handle(new Request('https://x/wv/graphs'), { DB_WV: db } as WorldviewEnv);
  const body = await res.json() as { ok: boolean; data: { graphs: Array<{ id: string; title: string; nodes: number }> } };
  assert.deepEqual(body.data.graphs.map((g) => g.id), ['al-rum', 'quran-text']);
  assert.equal(body.data.graphs[1].nodes, 112);
});

test('a graph the rows do not name is not found', async () => {
  const router = new Router<WorldviewEnv>();
  graphRoutes(router);
  const res = await router.handle(new Request('https://x/wv/graphs/nope'), { DB_WV: db } as WorldviewEnv);
  assert.equal(res.status, 404);
});
