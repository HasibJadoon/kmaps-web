import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { card, fullPath, youtubeThumb, domainDoors, domainPage, episodePage, ltrLines, prompterOf, manifest, nowPage, pipelinePage, seriesPage, stageNow } from '../src/studio/model';
import type { EpisodeBundle, Registry } from '../src/studio/types';

// the registry and the first six episodes exactly as studio.py wrote them to the local D1
const fx = JSON.parse(readFileSync(join(__dirname, 'fixtures/studio.json'), 'utf8'));
const reg = fx.registry as Registry;
const eps = fx.episodes as EpisodeBundle[];
const ep = (id: string) => eps.find((e) => e.ep.id === id)!;

/// every string a view shows that came from a *_key must have resolved: no "stage.", "section.", "nav." … left raw
function noRawKeys(obj: unknown, path = ''): string[] {
  if (typeof obj === 'string') return /^(nav|stage|section|group|check|role|part|series|arc|domain|show|now|person|empty|presenter|workflow)\.[\w.-]+$/.test(obj) ? [`${path}=${obj}`] : [];
  if (Array.isArray(obj)) return obj.flatMap((x, i) => noRawKeys(x, `${path}[${i}]`));
  if (obj && typeof obj === 'object') return Object.entries(obj).filter(([k]) => !['labels', 'tokens', 'accent', 'icon', 'tone'].includes(k)).flatMap(([k, v]) => noRawKeys(v, `${path}.${k}`));
  return [];
}

test('stages are derived from rows: 001 published, 002 at Ready to film', () => {
  assert.equal(stageNow(reg, ep('EP:dz-qr:001'))?.key, 'published');
  assert.equal(stageNow(reg, ep('EP:dz-qr:002'))?.key, 'ready');
  assert.equal(stageNow(reg, ep('EP:dz-wv:001'))?.key, 'research');
  assert.equal(card(reg, ep('EP:dz-qr:002')).stage?.label, 'Ready to film');
  assert.equal(card(reg, ep('EP:bh-films:008')).stage?.label, 'To publish');     // in hand, not yet out
  assert.equal(card(reg, ep('EP:bh-films:001')).stage?.label, 'Published');
  assert.equal(card(reg, ep('EP:dz-qr:002')).boundary, '40:1–5');
  assert.deepEqual(card(reg, ep('EP:dz-qr:002')).people, ['Hasib', 'Ali']);
  assert.deepEqual(card(reg, ep('EP:dz-wv:001')).people, ['Hasib', 'Ali']);   // the manager row is not a host tag
});

test('the manifest carries the look, the words and the navigation, all from rows', () => {
  const m = manifest(reg, 'ipad');
  assert.equal(m.tokens['accent'].value, '#E6A34A');
  assert.deepEqual(m.nav.map((n) => n.kind), ['nav_item', 'nav_item', 'series_list']);
  assert.equal(m.nav[0].label, 'Now');
  const series = (m.nav[2] as { series: Array<{ label: string }> }).series.map((s) => s.label);
  assert.deepEqual(series, ['Do Zāwiya · Worldview', 'Do Zāwiya · Qurʾān', 'Reading Ibn ʿĀshūr', 'Qurʾān Understanding', 'Passage by Passage']);
  assert.deepEqual(noRawKeys(m), []);
});

test('the episode page follows VIEW:episode in order and hides sections whose rule does not hold', () => {
  const p = episodePage(reg, ep('EP:dz-qr:002'), 'ipad', eps);
  const related = p.sections.find((s) => s.key === 'related')!.data as Array<{ label: string; items: Array<{ title: string; url: string }> }>;
  assert.deepEqual(related.map((g) => [g.label, g.items.map((i) => i.title)]), [['Passage by Passage', ['The Forgiver · 40:1–3', 'The Charge · 40:4–5']]]);
  assert.ok(related[0]!.items[0]!.url.startsWith('https://youtu.be/'));
  assert.deepEqual(p.sections.map((s) => s.key), ['header', 'people', 'stages', 'study', 'related', 'scenes', 'slides', 'checks']);
  const study = p.sections.find((s) => s.key === 'study')!.data as Array<{ label: string; items: unknown[] }>;
  assert.deepEqual(study.map((g) => [g.label, g.items.length]), [['Study', 4], ['Tafsīr scripts', 5], ['Slides', 14], ['Essays', 4], ['Notes', 3]]);
  const checks = p.sections.find((s) => s.key === 'checks')!.data as Array<{ key: string; result: string | null }>;
  assert.equal(checks.filter((c) => c.result === 'pass').length, 4);
  assert.deepEqual(noRawKeys(p), []);
  const p1 = episodePage(reg, ep('EP:dz-qr:001'), 'ipad');
  assert.ok(p1.sections.some((s) => s.key === 'publish'));       // published → the publish section shows
});

test('now, pipeline and series pages are built from the same rows', () => {
  const now = nowPage(reg, eps, 'ios');
  const next = now.sections.find((s) => s.key === 'next')!.data as { id: string };
  assert.equal(next.id, 'EP:dz-qr:002');                          // the episode closest to the camera
  const pub = now.sections.find((s) => s.key === 'out')!.data as Array<{ id: string }>;
  assert.ok(pub.map((e) => e.id).includes('EP:bh-films:006'));      // newest first: GHF06 went out 2026-11-25
  const boards = pipelinePage(reg, eps, 'ios').sections[0]!.data as Array<{ key: string; label: string; columns: Array<{ key: string; episodes: Array<{ id: string }> }> }>;
  assert.deepEqual(boards.map((b) => b.label), ['Episode sprint', 'Film']);
  const films = boards[1]!.columns;
  assert.deepEqual(films.map((c) => [c.key, c.episodes.length]), [['planned', 0], ['script', 0], ['cut', 2], ['delivered', 0], ['published', 9]]);
  const cols = boards[0]!.columns;
  assert.deepEqual(cols.map((c) => c.key), ['planned', 'research', 'scenes', 'ready', 'filmed', 'published']);
  assert.deepEqual(cols.find((c) => c.key === 'ready')!.episodes.map((e) => e.id), ['EP:dz-qr:002']);
  const s = seriesPage(reg, 'SER:dz-qr', eps, 'ios');
  const arcs = s.sections.find((x) => x.key === 'arcs')!.data as Array<{ label: string; episodes: Array<{ no: number }> }>;
  assert.deepEqual(arcs.map((a) => [a.label, a.episodes.map((e) => e.no)]), [['Ghāfir', [1, 2]]]);
  assert.deepEqual(noRawKeys([now, cols, s]), []);
});

test('study: one column per mufassir, rows per āyah, silent cells explicit; run carries the scene words from the registry', async () => {
  const { studyPage, ayatOfHeading, sceneParams, runPage } = await import('../src/studio/model');
  assert.deepEqual(ayatOfHeading('40:4–5 — مَا يُجَٰدِلُ', 40), [4, 5]);
  assert.deepEqual(ayatOfHeading('Introduction', 40), []);
  const docs = [
    { title: 'Tafsīr script — الطبري · 40:1–5', body: '# x\n## 40:1 — حمٓ\nfour views\n## 40:4–5 — …\nthe arguers' },
    { title: 'Tafsīr script — ابن عاشور · 40:1–5', body: '## Introduction\nthe names\n## 40:1–3 — …\nthe overture' },
  ];
  const p = studyPage(reg, ep('EP:dz-qr:002'), docs, 'ipad');
  const d = p.sections[0]!.data as { columns: string[]; rows: Array<{ ayah: string; cells: Array<Record<string, unknown>> }>; intro: unknown[] };
  assert.equal(d.rows.length, 5);
  assert.equal(d.rows[1]!.cells[0]!['silent'], 'Silent on this āyah');        // al-Ṭabarī says nothing separately on 40:2
  assert.deepEqual(d.rows[1]!.cells[1]!['shared'], [1, 2, 3]);                 // Ibn ʿĀshūr's one section covers 1–3
  assert.equal(d.rows[4]!.cells[0]!['text'], 'the arguers');
  assert.equal(d.intro.length, 1);
  assert.deepEqual(sceneParams(reg, ep('EP:dz-qr:002')), { face: 'mushaf', meaning: 'IT MEANS', lesson: 'WATCH THIS WORD', units: 'āyāt' });
  const run = runPage(reg, ep('EP:dz-qr:002'), { scenes: [{ no: 1, type: 'title' }] }, 'ipad');
  const s = run.sections[0]!.data as { items: unknown[]; room: string; people: Array<{ name: string }> };
  assert.equal(s.items.length, 1);
  assert.equal(s.room, 'studio/episodes/EP:dz-qr:002/room');
  assert.deepEqual(s.people.map((x) => x.name), ['Hasib', 'Ali']);
});

test('ltrLines marks English lines that start with Arabic, leaves Arabic lines alone', () => {
  assert.equal(ltrLines('علي told me\nقال الله'), '\u200Eعلي told me\nقال الله');
  assert.equal(ltrLines('\u200Ealready'), '\u200Ealready');
  assert.equal(ltrLines('plain English'), 'plain English');
});

test('prompterOf: prompter.* labels without prefix; footage = layout root + episode folder + footage rule dir', () => {
  const reg = { labels: { 'prompter.speed': 'Speed', 'presenter.next': 'Next' },
    layouts: [{ id: 'FL:x', scope: 'series', owner_ref: 'SER:x', root_path: 'icloud:K/EPS', episode_pattern: null, subfolders_json: '[]',
      asset_rules_json: '{"footage":"02_FOOTAGE/*"}' }] } as unknown as Parameters<typeof prompterOf>[0];
  const b = (folder: string | null) => ({ ep: { series_ref: 'SER:x', folder_path: folder } }) as unknown as Parameters<typeof prompterOf>[1];
  assert.deepEqual(prompterOf(reg, b('EP02 · T')), { labels: { speed: 'Speed' }, footage: 'icloud:K/EPS/EP02 · T/02_FOOTAGE' });
  assert.equal(prompterOf(reg, b(null)).footage, null);
});

test('dashboard doors: one per domain, counts add up; a card carries its domain and one step per stage', () => {
  const doors = domainDoors(reg, eps);
  assert.equal(doors.length, reg.domains.length);
  for (const d of doors) assert.equal(d.total, d.published + d.doing);
  const c = card(reg, ep('EP:dz-qr:002'));
  assert.equal(c.domain?.key, 'QR');
  assert.deepEqual(c.steps.slice(0, 4), ['done', 'done', 'done', 'current']);
  const page = domainPage(reg, 'QR', eps, 'ipad') as { view: string };
  assert.equal(page.view, 'VIEW:domain');
});

test('fullPath: an indexed file gets its series folder root in front; rooted paths stay', () => {
  const r = { layouts: [{ id: 'FL:x', scope: 'series', owner_ref: 'SER:x', root_path: 'icloud:K/Films', episode_pattern: null, subfolders_json: '[]', asset_rules_json: '{}' }] } as unknown as Registry;
  const b = { ep: { series_ref: 'SER:x' } } as unknown as EpisodeBundle;
  assert.equal(fullPath(r, b, 'GHF09/3_THUMBNAILS/t.jpg'), 'icloud:K/Films/GHF09/3_THUMBNAILS/t.jpg');
  assert.equal(fullPath(r, b, 'icloud:a/b.jpg'), 'icloud:a/b.jpg');
  assert.equal(fullPath(r, b, null), null);
});

// ── the Studio tree (0023) and shared channels ─────────────────────────────────────────────────────────────────────
import { seriesTree, channelOf, nodeTree, nodeDoor, channelDoors, structureOf, tabsOf } from '../src/studio/model';

/// the fixture registry with a node tree: studio → two channels → QR → groups (one nested, one empty) → series;
/// SER:dz-qr is under both channels (shared data)
function treeReg(): Registry {
  const r = structuredClone(reg) as Registry;
  const burhan = r.shows.find((x) => x.id !== 'SHOW:dozawiya')?.id ?? 'SHOW:burhan';
  r.nodes = [
    { id: 'N:s', parent_ref: null, kind: 'studio', ref: null, label_key: null, seq: 0, structure_json: '{}' },
    { id: 'N:b', parent_ref: 'N:s', kind: 'channel', ref: burhan, label_key: 'show.burhan', seq: 1, structure_json: '{}' },
    { id: 'N:d', parent_ref: 'N:s', kind: 'channel', ref: 'SHOW:dozawiya', label_key: 'show.dozawiya', seq: 2, structure_json: '{}' },
    { id: 'N:b:QR', parent_ref: 'N:b', kind: 'domain', ref: 'QR', label_key: 'domain.QR', seq: 1, structure_json: '{"views":["series"],"tabs":[{"key":"x","label_key":"tab.x","kind":"files","folders":["A"]}]}' },
    { id: 'N:b:QR:top', parent_ref: 'N:b:QR', kind: 'group', ref: null, label_key: 'sgroup.top', seq: 1, structure_json: '{}' },
    { id: 'N:b:QR:films', parent_ref: 'N:b:QR:top', kind: 'series', ref: 'SER:bh-films', label_key: null, seq: 1, structure_json: '{}' },
    { id: 'N:b:QR:sub', parent_ref: 'N:b:QR:top', kind: 'group', ref: null, label_key: 'sgroup.sub', seq: 2, structure_json: '{}' },
    { id: 'N:b:QR:dzqr', parent_ref: 'N:b:QR:sub', kind: 'series', ref: 'SER:dz-qr', label_key: null, seq: 1, structure_json: '{}' },
    { id: 'N:b:QR:empty', parent_ref: 'N:b:QR:top', kind: 'group', ref: null, label_key: 'sgroup.empty', seq: 3, structure_json: '{}' },
    { id: 'N:d:QR', parent_ref: 'N:d', kind: 'domain', ref: 'QR', label_key: 'domain.QR', seq: 1, structure_json: '{}' },
    { id: 'N:d:QR:t', parent_ref: 'N:d:QR', kind: 'group', ref: null, label_key: 'sgroup.top', seq: 1, structure_json: '{}' },
    { id: 'N:d:QR:dzqr', parent_ref: 'N:d:QR:t', kind: 'series', ref: 'SER:dz-qr', label_key: null, seq: 1, structure_json: '{}' },
  ];
  r.labels = { ...r.labels, 'sgroup.top': 'Top', 'sgroup.sub': 'Sub', 'sgroup.empty': 'Empty', 'tab.x': 'X' };
  return r;
}
const burhanOf = (r: Registry) => r.nodes!.find((x) => x.id === 'N:b')!.ref!;

test('the node tree: groups at any depth, series on any node, empty branches pruned, one channel at a time', () => {
  const r = treeReg();
  const t = nodeTree(r, eps, 'N:d:QR');                                        // Do Zāwiya sees its own episodes only
  assert.deepEqual(t.groups.map((g) => g.label), ['Top']);
  assert.deepEqual(t.groups[0].series.map((x) => x.id), ['SER:dz-qr']);
  const dz = eps.filter((b) => b.ep.series_ref === 'SER:dz-qr' && b.ep.kind === 'long' && b.ep.status === 'active' && channelOf(r, b)?.id === 'SHOW:dozawiya').length;
  assert.equal(t.groups[0].series[0].total, dz);
  const b = nodeTree(r, eps, 'N:b:QR');                                        // Burhan: the shared series has none of its episodes → pruned
  assert.ok(!JSON.stringify(b).includes('"Empty"'));
  assert.ok(b.groups.every((g) => g.series.length || g.groups.length));
});

test('a series both channels record is a node under each, with each channel\'s episodes; merged once in the domain view', () => {
  const r = treeReg();
  const b = eps.find((x) => x.ep.series_ref === 'SER:dz-qr' && x.ep.kind === 'long')!;
  const moved = eps.map((x) => (x === b ? { ...x, ep: { ...x.ep, show_ref: burhanOf(r) } } : x));
  const bt = nodeTree(r, moved, 'N:b:QR');
  const inBurhan = JSON.stringify(bt).includes('"id":"SER:dz-qr"');
  assert.ok(inBurhan);                                                          // now Burhan records one of its episodes
  const merged = seriesTree(r, 'QR', moved);
  const ids: string[] = [];
  const walk = (t: { series: Array<{ id: string }>; groups: Array<{ series: Array<{ id: string }>; groups: unknown[] }> }) => { ids.push(...t.series.map((x) => x.id)); (t.groups as never[]).forEach(walk); };
  walk(merged as never);
  assert.equal(ids.filter((x) => x === 'SER:dz-qr').length, 1);                 // once, across both channels
});

test('structure is inherited downwards; tabs come from the node or the workflow; doors carry views with their channel', () => {
  const r = treeReg();
  assert.deepEqual(structureOf(r, 'N:b:QR:films').views, ['series']);
  const film = eps.find((x) => x.ep.series_ref === 'SER:bh-films')!;
  assert.deepEqual(tabsOf(r, film).map((t) => t.key), ['x']);                   // from the domain node's structure
  const d = nodeDoor(r, eps, 'N:d:QR')!;
  assert.equal(d.channel?.id, 'SHOW:dozawiya');
  assert.ok(d.views.every((v) => !v.path || v.path.includes('channel=')));
  const home = channelDoors(r, eps);
  assert.deepEqual(home.map((c) => c.id), ['N:b', 'N:d']);
  assert.ok(home.every((c) => c.domains.every((x) => !('tree' in x))));        // the home carries counts, not trees
});

test('channels: an episode may take another channel on the same series; null falls back to the series', () => {
  const b = ep('EP:dz-qr:002');
  const series = reg.series.find((x) => x.id === b.ep.series_ref)!;
  assert.equal(channelOf(reg, b)?.id, series.show_ref);
  const other = reg.shows.find((x) => x.id !== series.show_ref)!;
  const moved = { ...b, ep: { ...b.ep, show_ref: other.id } };
  assert.equal(channelOf(reg, moved)?.id, other.id);
  assert.equal(card(reg, moved).channel?.id, other.id);
  const page = seriesPage(reg, b.ep.series_ref, [...eps.filter((x) => x.ep.id !== b.ep.id), moved], 'ios', series.show_ref);
  assert.ok(!JSON.stringify(page).includes(`"id":"${b.ep.id}"`));
});

test('a group is drawn as its layout token says, and a reference clip in R2 shows its source video', () => {
  const r2 = { ...reg, tokens: [...reg.tokens, { key: 'layout.group.study', value: 'cards' }] } as Registry;
  const p = episodePage(r2, ep('EP:dz-qr:002'), 'ipad', eps);
  const study = p.sections.find((s) => s.key === 'study')!.data as Array<{ key: string; layout: string | null }>;
  assert.equal(study.find((g) => g.key === 'study')?.layout, 'cards');
  assert.equal(study.find((g) => g.key === 'tafsir')?.layout, null);           // no token: rows
  assert.equal(youtubeThumb('https://backend.k-maps.com/api/wv/audio/studio/dz-wv/001/refs/_A7pFcnHVoo-0758-1002.mp4'),
    'https://i.ytimg.com/vi/_A7pFcnHVoo/mqdefault.jpg');
  assert.equal(youtubeThumb('https://backend.k-maps.com/api/wv/audio/studio/dz-wv/001/raw-2026-12-12-8983b8f2425cc266.m4a'), null);
});
