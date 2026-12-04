// GET /wv/ui: every screen's words and settings, one flat list of { key, text } — "<screen>.<key>".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Router } from '../../shared/src/router';
import { uiRoutes } from '../src/routes/ui';
import type { WorldviewEnv } from '../src/env';

const rows = [
  { slug: 'ui.atlas', config_json: JSON.stringify({ labels: { search: 'Search the Atlas', items: '{n} items', items_one: '1 item' } }) },
  { slug: 'ui.lens', config_json: JSON.stringify({ labels: { title: 'Qurʾānic Lens' }, config: { surah: 30, ayah_from: 2 } }) },
  { slug: 'ui.broken', config_json: '{not json' },
];
const db = { prepare: () => ({ bind: () => ({ all: async () => ({ results: rows }) }) }) } as unknown as D1Database;

test('screen words come flat, settings as text, broken rows skipped', async () => {
  const router = new Router<WorldviewEnv>();
  uiRoutes(router);
  const res = await router.handle(new Request('https://x/wv/ui'), { DB_WV: db } as WorldviewEnv);
  const body = await res.json() as { ok: boolean; data: { entries: Array<{ key: string; text: string }> } };
  assert.equal(body.ok, true);
  const map = Object.fromEntries(body.data.entries.map((e) => [e.key, e.text]));
  assert.equal(map['atlas.search'], 'Search the Atlas');
  assert.equal(map['atlas.items_one'], '1 item');
  assert.equal(map['lens.title'], 'Qurʾānic Lens');
  assert.equal(map['lens.surah'], '30');
  assert.equal(map['lens.ayah_from'], '2');
  assert.equal(Object.keys(map).some((k) => k.startsWith('broken.')), false);
});
