// GET /wv/library: every stored work in one light answer — never cut at a page of 100, arcs left out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Router } from '../../shared/src/router';
import { sourceRoutes } from '../src/routes/sources';
import type { WorldviewEnv } from '../src/env';

const works = Array.from({ length: 250 }, (_, i) => ({ id: `src-${i}`, title: `Work ${i}`, source_type: i % 2 ? 'book' : 'video' }));
let seen = '';
const db = {
  prepare: (sql: string) => {
    const lib = /FROM wv_sources WHERE ifnull/.test(sql);
    if (lib) seen = sql;
    const results = lib ? works : [];
    return { bind: () => ({ all: async () => ({ results }) }), all: async () => ({ results }) };
  },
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
  const lenses = (body.data as unknown as { lenses: Array<{ key: string; groups: Array<{ idx: number[] }> }> }).lenses;
  for (const l of lenses) assert.equal(l.groups.reduce((n, g) => n + g.idx.length, 0), 250, `${l.key} shelves every work`);
});

import { libraryLenses, type LibraryWork } from '../src/lib/library-lenses';

test('every lens puts every work on exactly one shelf; the unnamed go on the last shelf', () => {
  const w = (id: string, o: Partial<LibraryWork>): LibraryWork => ({ id, title: id, source_type: null, source_domain: null,
    tradition_id: null, person_ref: null, author: null, published_year: null, ...o });
  const works = [
    w('a', { source_type: 'book', source_domain: 'religious', tradition_id: 'wv-tradition-islam', person_ref: 'PN:ghazali', published_year: 1100 }),
    w('b', { source_type: 'book', source_domain: 'religious', person_ref: 'PN:ghazali', published_year: 1105 }),
    w('c', { source_type: 'video', source_domain: 'political', author: 'Imam Tom' }),
    w('d', { source_type: 'diwan' }),
  ];
  const lenses = libraryLenses(works,
    [{ id: 'religious', title: 'Religion', title_ar: 'الدين' }],
    [{ id: 'wv-tradition-islam', title: 'Islam', title_ar: 'الإسلام' }],
    [{ id: 'PN:ghazali', name: 'al-Ghazālī', name_ar: 'الغزالي', person_type: 'theologian', years: '1058–1111' }]);
  assert.deepEqual(lenses.map((l) => l.key), ['type', 'field', 'author', 'tradition']);
  for (const l of lenses) {
    const all = l.groups.flatMap((g) => g.idx).sort();
    assert.deepEqual(all, [0, 1, 2, 3], `${l.key} covers every work once`);
    for (const g of l.groups) assert.equal(g.count, g.idx.length);
  }
  const type = lenses[0].groups;
  assert.equal(type[0].title, 'Books');
  assert.deepEqual(type[0].idx, [1, 0], 'newest first');
  const author = lenses[2].groups;
  assert.equal(author[0].title, 'al-Ghazālī');
  assert.equal(author[0].section, 'Theologians');
  assert.equal(author[0].line, '1058–1111');
  assert.ok(author.some((g) => g.title === 'Imam Tom'));
  assert.equal(author.at(-1)?.title, 'Author not named');
  assert.equal(lenses[1].groups[0].title, 'Religion');
  assert.equal(lenses[3].groups.at(-1)?.title, 'No tradition named');
  assert.equal(lenses[3].groups.at(-1)?.count, 3);
});
