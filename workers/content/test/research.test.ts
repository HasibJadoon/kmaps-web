// Research: one view over the reader's own notes and the ones shared into their workspaces. Hasib and Ali share
// Do Zāwiya; Sadaf is in no workspace with them. A shared note is read by the workspace's members only, a private one by
// its author only; the quick log files a note by subject, sub-domain, series, episode and source, and may share it only
// into the author's own workspaces. Core says who is in which workspace (faked here by the bearer token).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Router } from '../../shared/src/router';
import { fakeD1 } from '../../shared/test/d1-sqlite';
import { researchRoutes, ledeOf } from '../src/routes/research';
import { docSpaceRoutes } from '../src/routes/docspace';
import type { ContentEnv } from '../src/env';

const HASIB = 'CORE:H', ALI = 'CORE:A', SADAF = 'CORE:S';
const DZ = { id: 'WS:DOZAWIYA', title: 'Do Zāwiya', members: [{ id: HASIB, name: 'Hasib' }, { id: ALI, name: 'Ali' }] };

function env(): ContentEnv {
  const DB_CM = fakeD1((db) => {
    db.exec(`CREATE TABLE cm_notes (note_id TEXT PRIMARY KEY, core_user_ref TEXT NOT NULL, note_type TEXT DEFAULT 'note', title TEXT,
               body_text TEXT DEFAULT '', is_pinned INT DEFAULT 0, tags_json TEXT DEFAULT '[]', workspace_ref TEXT, meta_json TEXT DEFAULT '{}',
               visibility TEXT DEFAULT 'private', domain TEXT, surah INT, ayah_from INT, ayah_to INT, ocr_text TEXT, folder_ref TEXT,
               deleted_at TEXT, passage_ref TEXT, stage TEXT, parent_ref TEXT, published_doc_ref TEXT, published_at TEXT,
               created_at TEXT DEFAULT '2026-12-04', updated_at TEXT DEFAULT '2026-12-04')`);
    db.exec(`CREATE TABLE cm_note_targets (target_id TEXT PRIMARY KEY, note_id TEXT, target_ref TEXT, relation_type TEXT, seq_order INT DEFAULT 0)`);
    db.exec(`CREATE TABLE cm_note_stage (domain_key TEXT, stage_key TEXT, title TEXT, title_ar TEXT, hint TEXT, empty_text TEXT, accent TEXT, icon TEXT, sort_order INT DEFAULT 0)`);
    db.exec(`CREATE TABLE cm_note_domain (domain_key TEXT PRIMARY KEY, title TEXT, title_ar TEXT, subtitle TEXT, accent TEXT, icon TEXT, sort_order INT DEFAULT 0, status TEXT DEFAULT 'live')`);
    db.exec(`CREATE TABLE cm_note_group (domain_key TEXT, group_key TEXT, title TEXT, title_ar TEXT, icon TEXT, accent TEXT, sort_order INT DEFAULT 0, PRIMARY KEY (domain_key, group_key))`);
    db.exec(`CREATE TABLE cm_collections (collection_id TEXT PRIMARY KEY, core_user_ref TEXT, collection_type TEXT, title TEXT, title_ar TEXT, workspace_ref TEXT)`);
    db.exec(`CREATE TABLE cm_collection_items (item_id TEXT PRIMARY KEY, collection_id TEXT, target_ref TEXT, seq_order INT, item_note TEXT, meta_json TEXT DEFAULT '{}')`);
    db.exec(`CREATE TABLE cm_sources (source_id TEXT PRIMARY KEY, core_user_ref TEXT, source_type TEXT, title TEXT, subtitle TEXT, language TEXT,
               workspace_ref TEXT, meta_json TEXT DEFAULT '{}')`);
    db.exec(`CREATE TABLE cm_folders (id TEXT PRIMARY KEY, core_user_ref TEXT)`);
    db.exec(`INSERT INTO cm_note_stage (domain_key, stage_key, title, icon, empty_text, sort_order) VALUES
               ('research','log','Source log','books.vertical','Nothing logged yet.',1), ('research','brainstorm','Brainstorm','lightbulb',NULL,2),
               ('research','question','Question','questionmark.bubble',NULL,3), ('research','note','Note','note.text',NULL,4),
               ('worldview','brainstorm','Brainstorm',NULL,NULL,1)`);
    db.exec(`INSERT INTO cm_note_domain (domain_key, title, accent, sort_order, status) VALUES ('worldview','Worldview','#4BA8A4',1,'live'),
               ('quran','Qurʾān','#F2B233',2,'live'), ('research','Research','#D8B657',9,'hub')`);
    db.exec(`INSERT INTO cm_note_group (domain_key, group_key, title) VALUES ('worldview','bible','Bible')`);
    db.exec(`INSERT INTO cm_collections VALUES ('CM:COL:series:zawiya-bible','${HASIB}','series','Revelation and Human Reason',NULL,'WS:DOZAWIYA')`);
    db.exec(`INSERT INTO cm_collection_items VALUES ('CI:1','CM:COL:series:zawiya-bible','D:1',1,'Episode 1 · Six days','{"studio_ref":"EP:dz-wv:001"}')`);
    db.exec(`INSERT INTO cm_notes (note_id, core_user_ref, title, body_text, domain, meta_json, visibility, workspace_ref) VALUES
               ('N:h-private','${HASIB}','Hasib alone','only mine','worldview','{"kind":"note"}','private',NULL),
               ('N:h-shared','${HASIB}','Why re-read scripture?','The question.','worldview','{"kind":"question","category":"bible"}','workspace','WS:DOZAWIYA'),
               ('N:a-shared','${ALI}','Ali on Philo','Philo reads the days as order.','worldview','{"kind":"brainstorm"}','workspace','WS:DOZAWIYA'),
               ('N:s-own','${SADAF}','Sadaf alone','hers','quran','{}','private',NULL),
               ('N:s-other-ws','${SADAF}','Other workspace','not ours','quran','{}','workspace','WS:OTHER')`);
    db.exec(`INSERT INTO cm_note_targets VALUES ('T:1','N:h-shared','EP:dz-wv:001','episode',0), ('T:2','N:h-shared','CM:COL:series:zawiya-bible','series',1)`);
  });
  const CORE = {
    fetch: async (req: Request) => {
      const who = req.headers.get('Authorization')?.replace('Bearer ', '');
      const circles = who === HASIB || who === ALI ? [DZ] : [];
      return new Response(JSON.stringify({ ok: true, data: circles }), { headers: { 'Content-Type': 'application/json' } });
    },
  };
  return { DB_CM, CORE } as unknown as ContentEnv;
}

function app() {
  const r = new Router<ContentEnv>();
  researchRoutes(r); docSpaceRoutes(r);
  const e = env();
  return async (method: string, path: string, user: string, body?: unknown) => {
    const res = await r.handle(new Request(`http://internal.k-maps.local${path}`, {
      method, body: body === undefined ? undefined : JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', 'X-KM-User-Id': user, Authorization: `Bearer ${user}` },
    }), e);
    return { status: res.status, data: ((await res.json().catch(() => ({}))) as { data?: any }).data };
  };
}

const allIds = (data: any) => (data.sections as any[]).flatMap((s) => s.items.map((i: any) => i.id)).sort();

test('each reader sees their own notes and the ones shared into their workspaces, nothing else', async () => {
  const call = app();
  assert.deepEqual(allIds((await call('GET', '/cm/research', HASIB)).data), ['N:a-shared', 'N:h-private', 'N:h-shared']);
  assert.deepEqual(allIds((await call('GET', '/cm/research', ALI)).data), ['N:a-shared', 'N:h-shared']);
  assert.deepEqual(allIds((await call('GET', '/cm/research', SADAF)).data), ['N:s-other-ws', 'N:s-own']);
});

test('cards carry their names: kind, sub-domain, author, workspace, series and episode', async () => {
  const call = app();
  const { data } = await call('GET', '/cm/research?by=series', ALI);
  const ep = (data.sections as any[]).find((s) => s.key === 'ep:EP:dz-wv:001');
  assert.equal(ep.title, 'Revelation and Human Reason · Episode 1 · Six days');
  const q = ep.items[0];
  assert.equal(q.kindTitle, 'Question'); assert.equal(q.groupTitle, 'Bible'); assert.equal(q.authorName, 'Hasib');
  assert.equal(q.sharedWith, 'Do Zāwiya'); assert.equal(q.mine, false);
  assert.equal(data.hub.title, 'Research');
  assert.deepEqual((data.facets.people as any[]).map((p) => p.name), ['Me', 'Hasib']);
});

test('filters: by person, kind and subject', async () => {
  const call = app();
  assert.deepEqual(allIds((await call('GET', `/cm/research?person=${ALI}`, HASIB)).data), ['N:a-shared']);
  assert.deepEqual(allIds((await call('GET', '/cm/research?person=me', HASIB)).data), ['N:h-private', 'N:h-shared']);
  assert.deepEqual(allIds((await call('GET', '/cm/research?kind=question', HASIB)).data), ['N:h-shared']);
  const byKind = (await call('GET', '/cm/research?by=kind', HASIB)).data;
  assert.equal((byKind.sections as any[]).find((s) => s.key === 'kind:log').empty, 'Nothing logged yet.');
});

test('quick log: a podcast, filed and shared — Ali reads it, Sadaf does not', async () => {
  const call = app();
  const made = await call('POST', '/cm/research', HASIB, {
    kind: 'log', title: 'Episode on Genesis 1', body: 'Day as an age.', domain: 'worldview', group_title: 'Creation',
    episode: 'EP:dz-wv:001', source: { type: 'podcast', title: 'The Bible Project', by: 'Tim Mackie', url: 'https://bibleproject.com' },
    share: 'WS:DOZAWIYA',
  });
  assert.equal(made.status, 201);
  assert.equal(made.data.groupTitle, 'Creation');
  assert.equal(made.data.seriesTitle, 'Revelation and Human Reason');
  assert.equal(made.data.source.title, 'The Bible Project');
  assert.ok(allIds((await call('GET', '/cm/research', ALI)).data).includes(made.data.id));
  assert.ok(!allIds((await call('GET', '/cm/research', SADAF)).data).includes(made.data.id));
  const page = await call('GET', `/cm/research/note/${made.data.id}`, ALI);
  assert.equal(page.status, 200);
  assert.match(page.data.body, /\[The Bible Project\]\(https:\/\/bibleproject\.com\) · Tim Mackie/);
  assert.equal((await call('GET', `/cm/research/note/${made.data.id}`, SADAF)).status, 404);
});

test('quick log refuses what is not the author\'s to use', async () => {
  const call = app();
  assert.equal((await call('POST', '/cm/research', SADAF, { title: 'x', share: 'WS:DOZAWIYA' })).status, 400);
  assert.equal((await call('POST', '/cm/research', HASIB, { title: 'x', kind: 'essay' })).status, 400);
  assert.equal((await call('POST', '/cm/research', HASIB, { title: 'x', domain: 'worldview', group: 'nope' })).status, 400);
  assert.equal((await call('POST', '/cm/research', SADAF, { title: 'reply', parent: 'N:h-shared' })).status, 400);
  assert.equal((await call('POST', '/cm/research', HASIB, {})).status, 400);
});

test('a reply under a shared question stays shared and shows in its page', async () => {
  const call = app();
  const reply = await call('POST', '/cm/research', ALI, { kind: 'note', title: 'My answer', body: 'Because the frame moved.', parent: 'N:h-shared' });
  assert.equal(reply.status, 201);
  assert.equal(reply.data.sharedWith, 'Do Zāwiya');
  const page = await call('GET', '/cm/research/note/N:h-shared', HASIB);
  assert.match(page.data.body, /## My answer\n\n_Note · Ali · /);
});

test('the doc space shares the same way: a workspace note opens for its members only', async () => {
  const call = app();
  assert.equal((await call('GET', '/cm/docspace/N:a-shared', HASIB)).status, 200);
  assert.equal((await call('GET', '/cm/docspace/N:a-shared', SADAF)).status, 404);
  const ws = (await call('GET', '/cm/docspace?visibility=workspace', SADAF)).data.notes.map((n: any) => n.id);
  assert.deepEqual(ws, []);   // WS:OTHER is not hers either — no one sees every workspace
  assert.deepEqual((await call('GET', '/cm/docspace?visibility=workspace', ALI)).data.notes.map((n: any) => n.id).sort(), ['N:a-shared', 'N:h-shared']);
});

test('the hub\'s own words, for the card that leads to it', async () => {
  const call = app();
  const h = await call('GET', '/cm/research/head', ALI);
  assert.equal(h.status, 200); assert.equal(h.data.title, 'Research');
});

test('a card opens with its first line of prose', () => {
  assert.equal(ledeOf('# Head\n\n- list\n```graphic\n{}\n```\nSee [the research](x://y) now.'), 'See the research now.');
});
