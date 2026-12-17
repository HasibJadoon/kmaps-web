// Research: one view over the reader's own notes and the ones shared into their workspaces. Hasib and Ali share
// Do Zāwiya; Sadaf is in no workspace with them. A shared note is read by the workspace's members only, a private one by
// its author only; the quick log files a note by subject, sub-domain, series, episode and source, and may share it only
// into the author's own workspaces. Core says who is in which workspace (faked here by the bearer token).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Router } from '../../shared/src/router';
import { fakeD1 } from '../../shared/test/d1-sqlite';
import { researchRoutes, ledeOf, shortName } from '../src/routes/research';
import { docSpaceRoutes } from '../src/routes/docspace';
import type { ContentEnv } from '../src/env';

const HASIB = 'CORE:H', ALI = 'CORE:A', SADAF = 'CORE:S';
const DZ = { id: 'WS:DOZAWIYA', title: 'Do Zāwiya', members: [{ id: HASIB, name: 'Hasib' }, { id: ALI, name: 'Ali' }] };

function env(shelves = false, pins = false): ContentEnv {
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
    db.exec(`CREATE TABLE cm_collections (collection_id TEXT PRIMARY KEY, core_user_ref TEXT, collection_type TEXT, title TEXT, title_ar TEXT, workspace_ref TEXT, meta_json TEXT DEFAULT '{}')`);
    db.exec(`CREATE TABLE cm_collection_items (item_id TEXT PRIMARY KEY, collection_id TEXT, target_ref TEXT, seq_order INT, item_note TEXT, meta_json TEXT DEFAULT '{}')`);
    db.exec(`CREATE TABLE cm_sources (source_id TEXT PRIMARY KEY, core_user_ref TEXT, source_type TEXT, title TEXT, subtitle TEXT, language TEXT,
               workspace_ref TEXT, meta_json TEXT DEFAULT '{}')`);
    db.exec(`CREATE TABLE cm_folders (id TEXT PRIMARY KEY, core_user_ref TEXT)`);
    db.exec(`INSERT INTO cm_note_stage (domain_key, stage_key, title, icon, empty_text, sort_order) VALUES
               ('research','log','Source log','books.vertical','Nothing logged yet.',1), ('research','brainstorm','Brainstorm','lightbulb',NULL,2),
               ('research','question','Question','questionmark.bubble',NULL,3), ('research','note','Note','note.text',NULL,4),
               ('worldview','brainstorm','Brainstorm',NULL,NULL,1)`);
    if (shelves) db.exec(`INSERT INTO cm_note_stage (domain_key, stage_key, title, icon, hint, sort_order) VALUES
               ('research.home','brainstorm','Brainstorming','lightbulb.fill','Thinking aloud.',1), ('research.home','question','Question bank','questionmark.bubble.fill',NULL,2)`);
    if (pins) db.exec(`INSERT INTO cm_note_stage (domain_key, stage_key, title, icon, hint, sort_order) VALUES
               ('research.pin.worldview','episode:EP:dz-wv:001','Ep1 – Human Reason',NULL,NULL,1), ('research.pin.worldview','shelf:question','Question bank',NULL,NULL,2)`);
    db.exec(`INSERT INTO cm_note_domain (domain_key, title, accent, sort_order, status) VALUES ('worldview','Worldview','#4BA8A4',1,'live'),
               ('quran','Qurʾān','#F2B233',2,'live'), ('research','Research','#D8B657',9,'hub')`);
    db.exec(`INSERT INTO cm_note_group (domain_key, group_key, title) VALUES ('worldview','bible','Bible')`);
    db.exec(`INSERT INTO cm_collections VALUES ('CM:COL:series:zawiya-bible','${HASIB}','series','Revelation and Human Reason',NULL,'WS:DOZAWIYA','{"domain":"worldview","category":"bible"}'),
               ('CM:COL:series:ghafir','${HASIB}','series','Ghāfir',NULL,'WS:DOZAWIYA','{"domain":"quran"}')`);
    db.exec(`INSERT INTO cm_collection_items VALUES ('CI:2','CM:COL:series:zawiya-bible','D:2',2,'Episode 2 · Two creation stories','{"studio_ref":"EP:dz-wv:002"}')`);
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
  // Worldview keeps an episode's pages (its own database); it answers with what the caller may see, as core says
  const WORLDVIEW = {
    fetch: async (req: Request) => {
      const who = req.headers.get('Authorization')?.replace('Bearer ', '');
      const path = decodeURIComponent(new URL(req.url).pathname);
      const ours = who === HASIB || who === ALI;
      const page = (id: string, title: string, seq: number) => ({ id, title, subtitle: null, lede: 'Read this first.', icon: 'doc.text', kind: 'Episode page',
        authorId: HASIB, authorName: who === HASIB ? 'Me' : 'Hasib', mine: who === HASIB, sharedWith: 'Do Zāwiya', updatedAt: '2026-12-12', minutes: 9, seq });
      const json = (data: unknown, status = 200) => new Response(JSON.stringify({ ok: status === 200, data }), { status, headers: { 'Content-Type': 'application/json' } });
      if (path === '/wv/research/episode/EP:dz-wv:001') {
        return json({ episode: 'EP:dz-wv:001', pages: ours ? [page('wv-page:dz-wv:001:prep-sheet', 'Final preparation sheet', 1), page('wv-page:dz-wv:001:hub', 'Reference hub', 2)] : [] });
      }
      if (path === '/wv/research/page/wv-page:dz-wv:001:hub') {
        return ours ? json({ docId: 'wv-page:dz-wv:001:hub', title: 'Reference hub', body: '```track\n{}\n```', kicker: null, badge: 'Episode page', facts: [], tags: [], minutes: 9, slug: null, titleAr: null })
          : json(null, 404);
      }
      return json({ episode: null, pages: [] });
    },
  };
  return { DB_CM, CORE, WORLDVIEW } as unknown as ContentEnv;
}

function app(opts: { shelves?: boolean; pins?: boolean } = {}) {
  const r = new Router<ContentEnv>();
  researchRoutes(r); docSpaceRoutes(r);
  const e = env(opts.shelves, opts.pins);
  return async (method: string, path: string, user: string, body?: unknown) => {
    const res = await r.handle(new Request(`http://internal.k-maps.local${path}`, {
      method, body: body === undefined ? undefined : JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', 'X-KM-User-Id': user, Authorization: `Bearer ${user}` },
    }), e);
    return { status: res.status, data: ((await res.json().catch(() => ({}))) as { data?: any }).data };
  };
}

const allIds = (data: any) => (data.items as any[]).map((i) => i.id).sort();
/** Every entry reachable from a screen: follow its cards down to the entries, as a reader would. */
async function reach(call: ReturnType<typeof app>, user: string, params: Record<string, string> = {}): Promise<string[]> {
  const qs = new URLSearchParams(params).toString();
  const { data } = await call('GET', `/cm/research${qs ? `?${qs}` : ''}`, user);
  const below = await Promise.all((data.cards as any[]).map((c) => reach(call, user, Object.fromEntries(Object.entries(c.target).filter(([, x]) => x)) as Record<string, string>)));
  return [...new Set([...allIds(data), ...below.flat()])].sort();
}

test('each reader sees their own notes and the ones shared into their workspaces, nothing else', async () => {
  const call = app();
  assert.deepEqual(await reach(call, HASIB), ['N:a-shared', 'N:h-private', 'N:h-shared']);
  assert.deepEqual(await reach(call, ALI), ['N:a-shared', 'N:h-shared']);
  assert.deepEqual(await reach(call, SADAF), ['N:s-other-ws', 'N:s-own']);
  assert.deepEqual(await reach(call, HASIB, { domain: 'quran' }), []);
  assert.deepEqual(await reach(call, HASIB, { by: 'series' }), ['N:a-shared', 'N:h-private', 'N:h-shared']);
});

test('cards carry their names: kind, sub-domain, author, workspace, series and episode', async () => {
  const call = app();
  const { data } = await call('GET', '/cm/research?by=series&series=CM:COL:series:zawiya-bible&episode=EP:dz-wv:001', ALI);
  assert.equal(data.level.title, 'Revelation and Human Reason · Episode 1 · Six days');
  assert.equal(data.level.subtitle, '1 entry');
  const q = data.items[0];
  assert.equal(q.line, 'Episode 1 · Six days');
  assert.equal(q.kindTitle, 'Question'); assert.equal(q.groupTitle, 'Bible'); assert.equal(q.authorName, 'Hasib');
  assert.equal(q.sharedWith, 'Do Zāwiya'); assert.equal(q.mine, false);
  assert.equal(data.hub.title, 'Research');
  assert.deepEqual((data.facets.people as any[]).map((p) => p.name), ['Me', 'Hasib']);
});

test('filters: by person, kind and subject', async () => {
  const call = app();
  assert.deepEqual(allIds((await call('GET', `/cm/research?person=${ALI}`, HASIB)).data), ['N:a-shared']);
  assert.deepEqual(await reach(call, HASIB, { person: 'me' }), ['N:h-private', 'N:h-shared']);
  assert.deepEqual(allIds((await call('GET', '/cm/research?kind=question', HASIB)).data), ['N:h-shared']);
  assert.deepEqual(await reach(call, HASIB, { domain: 'worldview', group: '_none' }), ['N:a-shared', 'N:h-private']);
  assert.deepEqual(allIds((await call('GET', '/cm/research?q=philo', HASIB)).data), ['N:a-shared']);
});

test('every step is a screen of cards; a step with one card is passed over; the last screen is the entries', async () => {
  const call = app();
  // Hasib has Worldview only, so the subject step is passed over: the home is the series, then Worldview's sub-domains
  const home = (await call('GET', '/cm/research', HASIB)).data;
  assert.equal(home.level.home, true);
  assert.deepEqual(home.items, []);
  assert.deepEqual((home.cards as any[]).map((c) => [c.title, c.count, c.target.group ?? c.target.series, c.subtitle]),
    [['Ghāfir', 0, 'CM:COL:series:ghafir', null], ['Revelation and Human Reason', 1, 'CM:COL:series:zawiya-bible', '2 episodes'],
      ['Bible', 1, 'bible', null], ['General', 2, '_none', 'Brainstorms 1 · Notes 1']]);
  // inside General: a card per kind
  const general = (await call('GET', '/cm/research?group=_none', HASIB)).data;
  assert.deepEqual(general.items, []);
  assert.deepEqual((general.cards as any[]).map((c) => [c.title, c.count, c.target.group, c.target.kind]), [['Brainstorms', 1, '_none', 'brainstorm'], ['Notes', 1, '_none', 'note']]);
  // inside a kind: the entries
  const notes = (await call('GET', '/cm/research?group=_none&kind=note', HASIB)).data;
  assert.deepEqual(notes.cards, []); assert.deepEqual(allIds(notes), ['N:h-private']);
  assert.equal(notes.level.title, 'Worldview · General · Notes');   // the passed-over subject still names the screen
  // one kind only inside Bible: straight to its entries
  const bible = (await call('GET', '/cm/research?group=bible', HASIB)).data;
  assert.deepEqual(bible.cards, []); assert.deepEqual(allIds(bible), ['N:h-shared']);
  assert.equal(bible.defaults.group, 'bible');

  const series = (await call('GET', '/cm/research?by=series', HASIB)).data;
  assert.deepEqual((series.cards as any[]).map((c) => [c.title, c.count]), [['Ghāfir', 0], ['Revelation and Human Reason', 1], ['Not in a series', 2]]);
  const kinds = (await call('GET', '/cm/research?by=kind', HASIB)).data;
  assert.deepEqual((kinds.cards as any[]).map((c) => c.title), ['Brainstorms', 'Questions', 'Notes']);
  const people = (await call('GET', '/cm/research?by=person', HASIB)).data;
  assert.deepEqual((people.cards as any[]).map((c) => [c.title, c.target.person]), [['Me', 'me'], ['Ali', ALI]]);
  // Sadaf has two Qurʾān notes of one kind: nothing to split, so her home is the entries
  const sadaf = (await call('GET', '/cm/research', SADAF)).data;
  assert.deepEqual(sadaf.cards, []); assert.deepEqual(allIds(sadaf), ['N:s-other-ws', 'N:s-own']);
});

test('entries offer chips for what the steps do not cover, and a quick log opens filed there', async () => {
  const call = app();
  const list = (await call('GET', '/cm/research?domain=worldview&group=_none&kind=note', HASIB)).data;
  assert.deepEqual(list.chips, []);   // one author, and kind is a step
  assert.deepEqual(list.defaults, { kind: 'note', domain: 'worldview', group: null, series: null, episode: null });
  const none = (await call('GET', '/cm/research?by=series&series=_none', HASIB)).data;
  assert.deepEqual((none.chips as any[]).map((c) => [c.param, c.title, c.count]), [['kind', 'Brainstorm', 1], ['kind', 'Note', 1], ['person', 'Ali', 1], ['person', 'Me', 1]]);
  assert.deepEqual(allIds((await call('GET', '/cm/research?by=series&series=_none&kind=note', HASIB)).data), ['N:h-private']);
});

test('Brainstorming and the Question bank have their own cards on the home, outside the sub-domains', async () => {
  const call = app({ shelves: true });
  const home = (await call('GET', '/cm/research?scope=worldview', HASIB)).data;
  // the two shelves, then what is left: one note, so no more cards — it is listed
  assert.deepEqual((home.cards as any[]).map((c) => [c.title, c.count, c.target.kind, c.subtitle]),
    [['Brainstorming', 1, 'brainstorm', 'Thinking aloud.'], ['Question bank', 1, 'question', null], ['Revelation and Human Reason', 1, undefined, '2 episodes']]);
  assert.deepEqual(allIds(home), ['N:h-private']);
  const qb = (await call('GET', '/cm/research?scope=worldview&kind=question', HASIB)).data;
  assert.equal(qb.level.title, 'Question bank · Bible'); assert.equal(qb.level.icon, 'questionmark.bubble.fill');
  assert.deepEqual(allIds(qb), ['N:h-shared']);
  assert.equal(qb.defaults.kind, 'question'); assert.equal(qb.defaults.group, 'bible');
  // the Bible sub-domain no longer holds the question: it is on its shelf
  assert.deepEqual(await reach(call, HASIB, { scope: 'worldview', group: 'bible' }), []);
  // nothing is lost: every entry is still reached from the home, and a search finds a shelved one
  assert.deepEqual(await reach(call, HASIB, { scope: 'worldview' }), ['N:a-shared', 'N:h-private', 'N:h-shared']);
  assert.deepEqual(allIds((await call('GET', '/cm/research?scope=worldview&q=scripture', HASIB)).data), ['N:h-shared']);
  // the other ways of grouping are unchanged
  const kinds = (await call('GET', '/cm/research?by=kind', HASIB)).data;
  assert.deepEqual((kinds.cards as any[]).map((c) => c.title), ['Brainstorms', 'Questions', 'Notes']);
});

test('a list comes a page at a time, cards with their opening line; the home reads no text', async () => {
  const call = app();
  const first = (await call('GET', '/cm/research?by=person&person=me&limit=1', HASIB)).data;
  assert.equal(first.items.length, 1); assert.equal(first.nextOffset, 1); assert.equal(first.total, 2);
  assert.ok(first.items.every((i: any) => typeof i.lede === 'string'));
  const second = (await call('GET', '/cm/research?by=person&person=me&limit=1&offset=1', HASIB)).data;
  assert.equal(second.items.length, 1); assert.equal(second.nextOffset, null);
  assert.deepEqual([...first.items, ...second.items].map((i: any) => i.id).sort(), ['N:h-private', 'N:h-shared']);
});

test('scoped to one subject (Worldview): only its entries, never another subject\'s', async () => {
  const call = app();
  const wv = (await call('GET', '/cm/research?scope=worldview', HASIB)).data;
  assert.equal(wv.level.home, true);
  assert.deepEqual((wv.cards as any[]).map((c) => [c.title, c.count]), [['Revelation and Human Reason', 1], ['Bible', 1], ['General', 2]]);
  assert.deepEqual((wv.facets.domains as any[]).map((d) => d.key), ['worldview']);
  const sadaf = (await call('GET', '/cm/research?scope=worldview', SADAF)).data;   // her notes are all Qurʾān
  assert.deepEqual(sadaf.cards, []); assert.deepEqual(sadaf.items, []); assert.equal(sadaf.total, 0);   // nor a series that is not hers
  const list = (await call('GET', '/cm/research?scope=worldview&group=_none&kind=note', HASIB)).data;
  assert.equal(list.level.title, 'General · Notes');
  assert.deepEqual(allIds(list), ['N:h-private']);
  assert.equal(list.defaults.domain, 'worldview');
  assert.deepEqual(allIds((await call('GET', '/cm/research?scope=worldview&domain=quran&q=a', SADAF)).data), []);   // the scope wins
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
  assert.ok((await reach(call, ALI)).includes(made.data.id));
  assert.ok(!(await reach(call, SADAF)).includes(made.data.id));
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

test('the Question bank is a tree: a bank holds sections, a section holds questions, a question holds its notes and references', async () => {
  const call = app({ shelves: true });
  // N:h-shared is the bank (episode 1); two questions under it, in the order written; one carries references
  const refs = [{ type: 'passage', title: 'Exodus 31:17', where: 'and on the seventh day he rested', url: 'https://www.sefaria.org/Exodus.31.17' },
    { type: 'book', title: 'City of God', where: 'Book 11' }, { type: 'tablet', title: 'Something else' }];
  const q1 = (await call('POST', '/cm/research', HASIB, { kind: 'question', title: 'Did God rest?', parent: 'N:h-shared', refs })).data;
  const q2 = (await call('POST', '/cm/research', ALI, { kind: 'question', title: 'Is a day a day?', parent: 'N:h-shared' })).data;
  const sub = (await call('POST', '/cm/research', HASIB, { kind: 'question', title: 'What does "refreshed" mean?', parent: q1.id })).data;
  const note = (await call('POST', '/cm/research', ALI, { kind: 'note', title: 'The Hebrew verb', body: 'It is a breath.', parent: q1.id })).data;
  assert.equal(q1.sharedWith, 'Do Zāwiya'); assert.equal(q1.parent, 'N:h-shared');
  // every card says who it belongs to, its workspace and its domain; a question under a bank takes the bank's
  assert.deepEqual(q1.facts.map((x: any) => [x.label, x.value]), [['Belongs to', 'Hasib'], ['Workspace', 'Do Zāwiya'], ['Domain', 'Worldview · Bible']]);
  assert.deepEqual(q2.facts.map((x: any) => x.value), ['Ali', 'Do Zāwiya', 'Worldview · Bible']);
  const own = (await call('GET', '/cm/research?group=_none&kind=note', HASIB)).data.items[0];
  assert.deepEqual(own.facts.map((x: any) => [x.value, x.icon]), [['Hasib', 'person.fill'], ['Private', 'lock.fill'], ['Worldview', 'square.grid.2x2']]);
  assert.deepEqual(q1.refs.map((r: any) => [r.type, r.typeTitle, r.icon, r.title, r.where, r.url]), [
    ['passage', 'Passage', 'text.quote', 'Exodus 31:17', 'and on the seventh day he rested', 'https://www.sefaria.org/Exodus.31.17'],
    ['book', 'Book', 'book.closed', 'City of God', 'Book 11', null], ['tablet', 'Tablet', 'link', 'Something else', null, null]]);
  assert.equal((await call('POST', '/cm/research', HASIB, { title: 'x', refs: [{ type: 'link' }] })).status, 400);
  assert.equal((await call('POST', '/cm/research', HASIB, { title: 'x', refs: [{ title: 'bad', url: 'javascript:alert(1)' }] })).status, 400);

  // the episode's own screen opens with its Question bank, which counts the questions in the tree, not the bank
  const ep = (await call('GET', '/cm/research?episode=EP:dz-wv:001', HASIB)).data;
  const bankCard = (ep.cards as any[]).find((c) => c.key === 'shelf:question');
  assert.equal(bankCard.title, 'Question bank'); assert.equal(bankCard.count, 2);   // q2 and q1's sub-question are the leaves
  assert.equal(bankCard.target.episode, 'EP:dz-wv:001'); assert.equal(bankCard.target.kind, 'question');
  const bank = (await call('GET', '/cm/research?kind=question&episode=EP:dz-wv:001', HASIB)).data;
  assert.equal(bank.level.title, 'Question bank · Worldview · Bible · Episode 1 · Six days');
  assert.deepEqual((bank.items as any[]).map((i) => [i.id, i.drill, i.parts]), [['N:h-shared', true, '2 questions']]);

  // the bank as a screen: its questions in order, each saying what hangs under it
  const top = (await call('GET', '/cm/research?parent=N:h-shared', ALI)).data;
  assert.equal(top.level.title, 'Why re-read scripture?'); assert.equal(top.level.subtitle, '2 questions');
  assert.equal(top.node.id, 'N:h-shared'); assert.equal(top.node.body, 'The question.'); assert.deepEqual(top.trail, []);
  assert.deepEqual(top.cards, []); assert.equal(top.total, 2); assert.equal(top.defaults.kind, 'question');
  assert.deepEqual((top.items as any[]).map((i) => [i.title, i.drill, i.parts]),
    [['Did God rest?', true, '1 question · 1 note · 3 references'], ['Is a day a day?', true, null]]);
  // one question: its sub-question and its note; the way back up; a note on it is the next thing to write
  const one = (await call('GET', `/cm/research?parent=${q1.id}`, HASIB)).data;
  assert.deepEqual(one.trail, [{ id: 'N:h-shared', title: 'Why re-read scripture?' }]);
  assert.equal(one.node.refs.length, 3);
  // its questions are the table; its note is a row under it
  assert.equal(one.layout, 'table');
  assert.deepEqual((one.items as any[]).map((i) => [i.id, i.kind, i.drill]), [[sub.id, 'question', true]]);
  assert.deepEqual((one.notes as any[]).map((i) => [i.id, i.kind, i.drill]), [[note.id, 'note', false]]);
  const leaf = (await call('GET', `/cm/research?parent=${q2.id}`, HASIB)).data;
  assert.deepEqual(leaf.items, []); assert.equal(leaf.defaults.kind, 'note'); assert.equal(leaf.level.subtitle, 'Question');
  // nobody outside the workspace opens it
  assert.equal((await call('GET', `/cm/research?parent=${q1.id}`, SADAF)).status, 404);

  // read as a page: the references, the sub-question as a link to its own page, the note in full
  const page = (await call('GET', `/cm/research/note/${q1.id}`, ALI)).data;
  assert.match(page.body, /## References\n\n- \*\*Passage\*\* · \[Exodus 31:17\]\(https:\/\/www\.sefaria\.org\/Exodus\.31\.17\) · and on the seventh day he rested\n- \*\*Book\*\* · City of God · Book 11/);
  assert.ok(page.body.includes(`## Questions\n\n- [What does "refreshed" mean?](com.kmaps.app://reader/cm/research/note/${encodeURIComponent(sub.id)})`));
  assert.match(page.body, /## The Hebrew verb\n\n_Note · Me · /);
});

test('a home cut down to the owner\'s picks: an episode, and the Question bank holding episodes\' banks, each opening its questions', async () => {
  const call = app({ shelves: true, pins: true });
  // two banks: the episode's (N:h-shared: a question that holds a sub-question, and another), and the channel's
  const q1 = (await call('POST', '/cm/research', HASIB, { kind: 'question', title: 'Did God rest?', parent: 'N:h-shared' })).data;
  await call('POST', '/cm/research', HASIB, { kind: 'question', title: 'What does "refreshed" mean?', parent: q1.id });
  await call('POST', '/cm/research', ALI, { kind: 'question', title: 'Is a day a day?', parent: 'N:h-shared' });
  const ch = (await call('POST', '/cm/research', HASIB, { kind: 'question', title: 'The channel\'s questions', domain: 'worldview', workspace: 'WS:DOZAWIYA' })).data;
  await call('POST', '/cm/research', HASIB, { kind: 'question', title: 'How does a paradigm become a lens?', parent: ch.id });

  // Worldview's home: only the picks, in their order; the full hub everywhere else
  const home = (await call('GET', '/cm/research?scope=worldview', HASIB)).data;
  assert.deepEqual((home.cards as any[]).map((c) => [c.title, c.subtitle, c.count]),
    [['Ep1 – Human Reason', 'Episode 1 · Six days', 4], ['Question bank', null, 2]]);   // the channel's bank is no episode's
  assert.deepEqual(home.cards[0].target, { by: 'series', domain: 'worldview', series: 'CM:COL:series:zawiya-bible', episode: 'EP:dz-wv:001' });
  assert.ok((await call('GET', '/cm/research', HASIB)).data.cards.length > 2);

  // the Question bank: an episode's banks only, one row each (owner 2026-12-12: "No outside but per episode"), no chips
  const t = (await call('GET', '/cm/research?scope=worldview&domain=worldview&kind=question&view=table', HASIB)).data;
  assert.equal(t.layout, 'table'); assert.deepEqual(t.cards, []); assert.equal(t.level.subtitle, '1 episode · 2 questions');
  assert.deepEqual((t.items as any[]).map((i) => [i.id, i.line, i.drill]), [['N:h-shared', '2 questions', true]]);
  assert.deepEqual(t.chips, []);
  // a bank picked: its questions, every one that holds no other, in the order written
  const one = (await call('GET', `/cm/research?scope=worldview&domain=worldview&kind=question&view=table&bank=N:h-shared`, HASIB)).data;
  assert.deepEqual((one.items as any[]).map((i) => i.title), ['What does "refreshed" mean?', 'Is a day a day?']);
  // the channel's bank, filed on no episode, is not in it
  assert.deepEqual((await call('GET', `/cm/research?scope=worldview&domain=worldview&kind=question&view=table&bank=${encodeURIComponent(ch.id)}`, HASIB)).data.items, []);
  // nobody outside the workspace sees a row of it
  assert.deepEqual((await call('GET', '/cm/research?scope=worldview&domain=worldview&kind=question&view=table', SADAF)).data.items, []);

  // the episode is one screen: no cards, its questions as the table, its other notes under it; a question with nothing
  // under it opens straight in the reader
  await call('POST', '/cm/research', HASIB, { kind: 'note', title: 'The docs', domain: 'worldview', episode: 'EP:dz-wv:001', series: 'CM:COL:series:zawiya-bible', workspace: 'WS:DOZAWIYA' });
  const ep = (await call('GET', `/cm/research?${new URLSearchParams(home.cards[0].target as Record<string, string>)}&scope=worldview`, HASIB)).data;
  assert.equal(ep.minimal, true); assert.deepEqual(ep.cards, []); assert.equal(ep.layout, 'table');
  assert.equal(ep.level.title, 'Episode 1 · Six days'); assert.equal(ep.level.subtitle, '2 questions · 2 pages · 1 note');
  assert.deepEqual((ep.items as any[]).map((i) => [i.title, i.drill]), [['What does "refreshed" mean?', false], ['Is a day a day?', false]]);
  // its pages kept in Worldview come first, then its own notes; a page opens in the reader through the same door
  assert.deepEqual((ep.notes as any[]).map((i) => [i.title, i.kind, i.drill]),
    [['Final preparation sheet', 'page', false], ['Reference hub', 'page', false], ['The docs', 'note', false]]);
  assert.deepEqual((ep.notes as any[])[1].facts.map((f: any) => f.value), ['Me', 'Do Zāwiya', 'Worldview']);
  assert.equal((await call('GET', '/cm/research/note/wv-page:dz-wv:001:hub', ALI)).data.title, 'Reference hub');
  assert.equal((await call('GET', '/cm/research/note/wv-page:dz-wv:001:hub', SADAF)).status, 404);
  // a link to the episode's Question bank opens the table too
  const link = (await call('GET', '/cm/research?scope=worldview&episode=EP:dz-wv:001&kind=question', HASIB)).data;
  assert.equal(link.layout, 'table'); assert.equal(link.level.title, 'Question bank · Episode 1 · Six days'); assert.deepEqual(link.notes, []);
});

test('every series comes as a card by itself, and every episode inside it, before anything is logged there', async () => {
  const call = app({ shelves: true });
  // Worldview's home: its own series only (Ghāfir is the Qurʾān's), as a card that opens the series
  const home = (await call('GET', '/cm/research?scope=worldview', ALI)).data;
  const card = (home.cards as any[]).find((c) => c.key === 'series:CM:COL:series:zawiya-bible');
  assert.deepEqual([card.title, card.subtitle, card.icon, card.accent, card.target], ['Revelation and Human Reason', '2 episodes', 'rectangle.stack', '#4BA8A4',
    { by: 'series', domain: 'worldview', series: 'CM:COL:series:zawiya-bible' }]);
  assert.ok(!(home.cards as any[]).some((c) => c.title === 'Ghāfir'));
  // the series: the Question bank across it, then both episodes — the second has nothing yet and still shows
  const ser = (await call('GET', '/cm/research?scope=worldview&by=series&series=CM:COL:series:zawiya-bible', ALI)).data;
  assert.equal(ser.level.title, 'Revelation and Human Reason');
  assert.deepEqual((ser.cards as any[]).map((c) => [c.title, c.count, c.target.kind ?? c.target.episode]),
    [['Question bank', 1, 'question'], ['Episode 1 · Six days', 1, 'EP:dz-wv:001'], ['Episode 2 · Two creation stories', 0, 'EP:dz-wv:002']]);
  // an empty episode: nothing listed, and a quick log opens filed there, in the series' own subject and sub-domain
  const ep2 = (await call('GET', '/cm/research?scope=worldview&by=series&series=CM:COL:series:zawiya-bible&episode=EP:dz-wv:002', ALI)).data;
  assert.deepEqual(ep2.cards, []); assert.deepEqual(ep2.items, []);
  assert.equal(ep2.level.title, 'Revelation and Human Reason · Episode 2 · Two creation stories');
  assert.deepEqual(ep2.defaults, { kind: null, domain: 'worldview', group: 'bible', series: 'CM:COL:series:zawiya-bible', episode: 'EP:dz-wv:002' });
  // the Series tab, everywhere: every series the reader can see
  const tab = (await call('GET', '/cm/research?by=series', ALI)).data;
  assert.deepEqual((tab.cards as any[]).filter((c) => c.key.startsWith('series:')).map((c) => [c.title, c.count]),
    [['Ghāfir', 0], ['Revelation and Human Reason', 1], ['Not in a series', 1]]);
  const hers = (await call('GET', '/cm/research?by=series', SADAF)).data;   // no series is hers: her notes are simply listed
  assert.deepEqual(hers.cards, []); assert.deepEqual(allIds(hers), ['N:s-other-ws', 'N:s-own']);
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

test('a workspace named in two scripts shows its Latin name in the narrow cell; any other name stays whole', () => {
  assert.equal(shortName('دو زاویہ — Do Zāwiya (Two Angles)'), 'Do Zāwiya');
  assert.equal(shortName('Do Zāwiya (Two Angles) — دو زاویہ'), 'Do Zāwiya');
  assert.equal(shortName('Cybernetics — Hasib & Arham'), 'Cybernetics — Hasib & Arham');
  assert.equal(shortName('دو زاویہ'), 'دو زاویہ');
});

import { episodeSteps } from '../src/routes/research';
test('an episode walks the same six steps, topic to recording, for any subject', () => {
  const p = (id: string, kind: string, discussion?: { analysed: boolean }) => ({ id, kind, discussion } as never);
  const s = episodeSteps([p('qr-page:dz-qr:001:topic', 'Topic'), p('qr-page:dz-qr:001:research', 'Research'),
    p('qr-page:dz-qr:001:talk-2026-12-20', 'Discussion', { analysed: false })]);
  assert.deepEqual(s.map((x) => [x.key, x.done]), [['topic', true], ['research', true], ['discussions', true], ['analysis', false], ['flow', false], ['record', false]]);
  assert.equal(episodeSteps([])[0].done, false);
});

test("the episode's own Master the flow note marks the master flow done", () => {
  const s = episodeSteps([], [{ kind: 'question' }, { kind: 'master' }, { kind: 'deck' }]);
  assert.deepEqual(s.map((x) => [x.key, x.done, x.count]).slice(0, 5),
    [['topic', true, null], ['research', true, 1], ['discussions', false, null], ['analysis', false, null], ['flow', true, null]]);
});
