// Research: the hub behind everything the channels make (owner 2026-12-04). One view over every note the reader can
// see — their own, and the ones shared into a workspace they belong to (Do Zāwiya: Hasib and Ali) — sorted by subject
// (domain → sub-domain), by series and episode, by kind (source log, brainstorm, question, note) or by person; and a
// quick log that writes one from the app or the Mac.
//
// No new tables. A note is a cm_notes row: domain = subject (cm_note_domain), sub-domain = meta.category
// (cm_note_group — the same join the shelves use), kind = meta.kind (its names and icons are cm_note_stage rows under
// domain 'research'), its series / episode / source = cm_note_targets rows (CM:COL… / EP:… / CS:…), a book or podcast =
// a cm_sources row, sharing = visibility 'workspace' + workspace_ref. The hub's own words are its cm_note_domain row
// ('research'). The worker shapes all of it — sections, chips, labels, ledes — and the apps only draw it.
import type { Router } from '../../../shared/src/router';
import { ok, created, notFound, badRequest, unauthorized } from '../../../shared/src/response';
import { query, queryOne, executeBatch } from '../../../shared/src/db';
import { typedId } from '../../../shared/src/ulid';
import type { ContentEnv } from '../env';
import { circlesOf, visibleTo, peopleOf, type Circle } from '../circles';
import { headingContents, minutesOf, type ReaderDocument } from '../reader';

const HUB = 'research';
/** Kinds with a card of their own on the hub's home, outside the sub-domains (Brainstorming, the Question bank): their
 *  words are cm_note_stage rows under this key, one per kind. */
const SHELVES = 'research.home';
/** The cards a subject's Research home is cut down to, when the owner picks them (owner 2026-12-05: "for now make this:
 *  Ep1 – Human Reason; the Question bank as a table, filter on top; remove all others"): cm_note_stage rows under
 *  `research.pin.<subject>`, stage_key `episode:<ref>` or `shelf:<kind>`, in sort_order. No rows: the full home. */
const PINS = 'research.pin.';
/** A source log names what was read or heard; these are the kinds of thing it can be. */
const SOURCE_KIND = 'log';
const SOURCE_TYPES = [
  { key: 'book', title: 'Book', icon: 'book.closed' }, { key: 'podcast', title: 'Podcast', icon: 'mic' },
  { key: 'talk', title: 'Talk or lecture', icon: 'person.wave.2' }, { key: 'video', title: 'Video', icon: 'play.rectangle' },
  { key: 'article', title: 'Article or page', icon: 'doc.richtext' }, { key: 'course', title: 'Course', icon: 'graduationcap' },
];

/** What a note can point to — a book, a passage of scripture or of a book, a page, one of our own docs, anything. */
const REF_TYPES = [...SOURCE_TYPES, { key: 'passage', title: 'Passage', icon: 'text.quote' }, { key: 'doc', title: 'Our doc', icon: 'doc.text' },
  { key: 'link', title: 'Link', icon: 'link' }];
export interface Ref { type: string; typeTitle: string; icon: string; title: string; where: string | null; url: string | null }

/** The references kept on a note (meta.refs): each a type, a title, where in it (a verse, a page), and a link. */
function refsOf(meta: Record<string, unknown>): Ref[] {
  const raw = Array.isArray(meta.refs) ? meta.refs : [];
  return raw.flatMap((r): Ref[] => {
    if (!r || typeof r !== 'object') return [];
    const o = r as Record<string, unknown>;
    const title = strOf(o.title);
    if (!title) return [];
    const type = strOf(o.type) ?? 'link';
    const known = REF_TYPES.find((t) => t.key === type);
    return [{ type, typeTitle: known?.title ?? type.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), icon: known?.icon ?? 'link', title, where: strOf(o.where), url: strOf(o.url) }];
  });
}

/** References as a quick log sends them, cleaned for meta.refs; null when one is malformed. */
function refsIn(raw: unknown): Array<Record<string, string>> | null {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw) || raw.length > 40) return null;
  const out: Array<Record<string, string>> = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object') return null;
    const o = r as Record<string, unknown>;
    const title = strOf(o.title);
    if (!title) return null;
    const url = strOf(o.url);
    if (url && !/^(https?:\/\/|com\.kmaps\.app:\/\/)/.test(url)) return null;
    out.push({ type: slug(strOf(o.type) ?? 'link') || 'link', title, ...(strOf(o.where) ? { where: strOf(o.where)! } : {}), ...(url ? { url } : {}) });
  }
  return out;
}

interface NoteRow {
  id: string; core_user_ref: string; title: string | null; body: string; domain: string | null;
  meta_json: string | null; tags_json: string | null; visibility: string; workspace_ref: string | null;
  parent_ref: string | null; created_at: string; updated_at: string; children: number;
}
interface ChildCount { parent: string; kind: string | null; n: number }
interface TargetRow { note_id: string; target_ref: string; relation_type: string }
interface KindRow { key: string; title: string; title_ar: string | null; hint: string | null; empty_text: string | null; accent: string | null; icon: string | null }
interface DomainRow { key: string; title: string; title_ar: string | null; subtitle: string | null; accent: string; icon: string | null; status: string }
interface GroupRow { domain: string; key: string; title: string; title_ar: string | null; icon: string | null; accent: string | null }
interface SeriesRow { id: string; title: string; title_ar: string | null; meta_json: string | null }
interface EpisodeRow { collection_id: string; seq_order: number; item_note: string | null; meta_json: string | null }
interface SourceRow { source_id: string; source_type: string; title: string; subtitle: string | null; meta_json: string | null }

export interface ResearchItem {
  id: string; kind: string; kindTitle: string; kindIcon: string | null; title: string; lede: string | null;
  domain: string | null; domainTitle: string | null; group: string | null; groupTitle: string | null;
  authorId: string; authorName: string; mine: boolean; sharedWith: string | null;
  series: string | null; seriesTitle: string | null; episode: string | null; episodeTitle: string | null;
  source: { id: string; type: string; title: string; by: string | null; url: string | null } | null;
  tags: string[]; children: number; accent: string | null; updatedAt: string;
  /** What it belongs to, in one line: its episode or series, and its source. */
  line: string | null;
  /** Whose it is and where it sits, as a card shows it: who it belongs to, its workspace, its domain. */
  facts: { key: string; label: string; value: string; icon: string }[];
  /** What it points to: books, passages, links (meta.refs). */
  refs: Ref[];
  /** What hangs under it, in one line ("3 questions · 2 notes · 1 reference"), and whether it opens as a screen of its own. */
  parts: string | null; drill: boolean; parent: string | null;
  /** Its place among an episode's cards (meta.card; a Worldview page's seq), or none (owner 2026-12-12: "3 cards",
   *  Master · Resources · Questions). A question bank that is a card stays one card: its questions open inside it. */
  card?: number | null;
  /** Where it opens when it is a screen of its own, not a reading (a Worldview page's meta.opens: the References hub). */
  opens?: string;
}

const parse = (s: string | null): Record<string, unknown> => { try { const v = JSON.parse(s ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const strOf = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const plural = (t: string) => (/s$/i.test(t) ? t : `${t}s`);
const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 40);

/** The line a card opens with: the first line of prose, links as their words, no heading, list, panel or block. */
export function ledeOf(body: string): string | null {
  let fence = false;
  for (const raw of body.split('\n')) {
    const l = raw.trim();
    if (l.startsWith('```')) { fence = !fence; continue; }
    if (fence || !l || /^(#|-|\*|>|\||\d+\.|::)/.test(l)) continue;
    const t = l.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '');
    return t.length > 220 ? `${t.slice(0, 217)}…` : t;
  }
  return null;
}

/** Everything the hub needs to name things, read once. */
async function vocabulary(env: ContentEnv, user: string, circles: Circle[]) {
  const ws = circles.map((c) => c.id);
  const [kinds, shelves, domains, groups, series, episodes] = await Promise.all([
    query<KindRow>(env.DB_CM, `SELECT stage_key AS key, title, title_ar, hint, empty_text, accent, icon FROM cm_note_stage WHERE domain_key = ? ORDER BY sort_order`, [HUB]),
    query<KindRow>(env.DB_CM, `SELECT stage_key AS key, title, title_ar, hint, empty_text, accent, icon FROM cm_note_stage WHERE domain_key = ? ORDER BY sort_order`, [SHELVES]),
    query<DomainRow>(env.DB_CM, `SELECT domain_key AS key, title, title_ar, subtitle, accent, icon, status FROM cm_note_domain ORDER BY sort_order`),
    query<GroupRow>(env.DB_CM, `SELECT domain_key AS domain, group_key AS key, title, title_ar, icon, accent FROM cm_note_group ORDER BY domain_key, sort_order, title`),
    query<SeriesRow>(env.DB_CM,
      `SELECT collection_id AS id, title, title_ar, meta_json FROM cm_collections WHERE collection_type = 'series'
         AND (core_user_ref = ?${ws.length ? ` OR workspace_ref IN (${ws.map(() => '?').join(', ')})` : ''}) ORDER BY title`, [user, ...ws]),
    query<EpisodeRow>(env.DB_CM,
      `SELECT i.collection_id, i.seq_order, i.item_note, i.meta_json FROM cm_collection_items i
         JOIN cm_collections c ON c.collection_id = i.collection_id AND c.collection_type = 'series'
        WHERE (c.core_user_ref = ?${ws.length ? ` OR c.workspace_ref IN (${ws.map(() => '?').join(', ')})` : ''}) ORDER BY i.seq_order`, [user, ...ws]),
  ]);
  const hub = domains.find((d) => d.key === HUB) ?? null;
  const subjects = domains.filter((d) => d.key !== HUB && d.status === 'live');
  const eps = episodes.map((e) => {
    const m = parse(e.meta_json);
    return { series: e.collection_id, ref: strOf(m.studio_ref) ?? `${e.collection_id}:${e.seq_order}`, no: e.seq_order, title: e.item_note ?? `Episode ${e.seq_order}` };
  });
  // a series says which subject and sub-domain it belongs to (meta.domain, meta.category): where its card shows
  const named = series.map((x) => { const m = parse(x.meta_json); return { id: x.id, title: x.title, title_ar: x.title_ar, domain: strOf(m.domain), category: strOf(m.category) }; });
  return { kinds, shelves, hub, subjects, groups, series: named, eps };
}
type Vocab = Awaited<ReturnType<typeof vocabulary>>;

/** A note's columns. `body`: 'none' for the light rows the hub counts and filters with (no text is read), 'head' for a
 *  card (enough of the text to find its opening line), 'full' is read apart, by the page that shows it. */
const select = (body: 'none' | 'head') => `SELECT n.note_id AS id, n.core_user_ref, n.title, ${body === 'none' ? `''` : `substr(n.body_text, 1, 4000)`} AS body,
                       n.domain, n.meta_json, n.tags_json, n.visibility, n.workspace_ref, n.parent_ref, n.created_at, n.updated_at, 0 AS children
                  FROM cm_notes n`;

/** A note as a hub card, named from the vocabulary. */
/** A workspace's name for a narrow cell. One written in two scripts ("دو زاویہ — Do Zāwiya (Two Angles)") is cut and
 *  reordered when a line truncates it, so the cell takes its Latin name alone ("Do Zāwiya"); any other name stays whole. */
export function shortName(title: string): string {
  if (!/[\u0600-\u06FF]/.test(title)) return title;
  const latin = title.split(/\s+[—–-]\s+/).find((part) => /[A-Za-z]/.test(part) && !/[\u0600-\u06FF]/.test(part));
  return latin?.replace(/\s*\([^)]*\)\s*$/, '').trim() || title;
}

function itemOf(n: NoteRow, targets: TargetRow[], sources: Map<string, SourceRow>, v: Vocab, user: string, people: Map<string, string>, circles: Circle[], under: ChildCount[] = []): ResearchItem {
  const meta = parse(n.meta_json);
  const kindKey = strOf(meta.kind) ?? 'note';
  const kind = v.kinds.find((k) => k.key === kindKey);
  const dom = v.subjects.find((d) => d.key === n.domain) ?? null;
  const groupKey = strOf(meta.category);
  const grp = groupKey ? v.groups.find((g) => g.domain === n.domain && g.key === groupKey) ?? null : null;
  const t = (rel: string) => targets.find((x) => x.note_id === n.id && x.relation_type === rel)?.target_ref ?? null;
  const series = t('series');
  const episode = t('episode');
  const srcRef = t('source');
  const src = srcRef ? sources.get(srcRef) : undefined;
  const sm = src ? parse(src.meta_json) : {};
  let tags: string[] = [];
  try { const a = JSON.parse(n.tags_json ?? '[]'); if (Array.isArray(a)) tags = a.map(String); } catch { /* none */ }
  const refs = refsOf(meta);
  // what hangs under it, by kind, in the kinds' own order
  const mine = under.filter((c) => c.parent === n.id);
  const kindName = (k: string) => (v.kinds.find((x) => x.key === k)?.title ?? k.replace(/_/g, ' ')).toLowerCase();
  const byKind = new Map<string, number>();
  for (const c of mine) { const k = c.kind ?? 'note'; byKind.set(k, (byKind.get(k) ?? 0) + c.n); }
  const order = (k: string) => { const i = v.kinds.findIndex((x) => x.key === k); return k === 'question' ? -1 : i < 0 ? 99 : i; };
  const hanging = [...byKind].sort((a, b) => order(a[0]) - order(b[0])).map(([k, c]) => `${c} ${c === 1 ? kindName(k) : plural(kindName(k))}`);
  if (refs.length) hanging.push(`${refs.length} ${refs.length === 1 ? 'reference' : 'references'}`);
  const below = mine.reduce((a, c) => a + c.n, 0);
  const shared = n.visibility === 'workspace' ? circles.find((c) => c.id === n.workspace_ref)?.title ?? null : null;
  const facts = [
    { key: 'owner', label: 'Belongs to', value: people.get(n.core_user_ref) ?? (n.core_user_ref === user ? 'Me' : 'Someone'), icon: 'person.fill' },
    { key: 'workspace', label: 'Workspace', value: shared ? shortName(shared) : 'Private', icon: shared ? 'person.2.fill' : 'lock.fill' },
    { key: 'domain', label: 'Domain', value: [dom?.title, grp?.title].filter(Boolean).join(' · ') || 'Unsorted', icon: grp?.icon ?? dom?.icon ?? 'square.grid.2x2' },
  ];
  return {
    id: n.id, kind: kindKey, kindTitle: kind?.title ?? kindKey.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase()), kindIcon: kind?.icon ?? null,
    title: n.title?.trim() || ledeOf(n.body) || 'Untitled', lede: n.title?.trim() ? ledeOf(n.body) : null,
    domain: n.domain, domainTitle: dom?.title ?? null, group: groupKey, groupTitle: grp?.title ?? null,
    authorId: n.core_user_ref, authorName: n.core_user_ref === user ? 'Me' : people.get(n.core_user_ref) ?? 'Someone',
    mine: n.core_user_ref === user,
    sharedWith: shared, facts,
    series, seriesTitle: series ? v.series.find((s) => s.id === series)?.title ?? null : null,
    episode, episodeTitle: episode ? v.eps.find((e) => e.ref === episode)?.title ?? null : null,
    source: src ? { id: src.source_id, type: src.source_type, title: src.title, by: src.subtitle, url: strOf(sm.url) } : null,
    refs, parts: hanging.join(' · ') || null, drill: below > 0 || kindKey === 'question', parent: n.parent_ref,
    card: typeof meta.card === 'number' ? meta.card : null,
    tags: tags.slice(0, 6), children: below, accent: grp?.accent ?? kind?.accent ?? dom?.accent ?? null, updatedAt: n.updated_at,
    // the line under its title: its own when it says one (meta.line, e.g. how our raw talk did on a question), else where it is from
    line: strOf(meta.line) ?? ([episode ? v.eps.find((e) => e.ref === episode)?.title : series ? v.series.find((x) => x.id === series)?.title : null,
      src ? [src.title, src.subtitle].filter(Boolean).join(' · ') : null].filter(Boolean).join('  ·  ') || null),
  };
}

/** The visible notes as cards. Which ones: the top level (`light`: without their text, links to sources or thread
 *  counts — what the hub counts, groups and filters with; `q` narrows them in SQL), the threads of one note (`parent`),
 *  one note (`id`), or one page of a list (`ids`, returned in that order). Nobody's text is read unless it is shown. */
async function itemsFor(env: ContentEnv, user: string, circles: Circle[], v: Vocab,
  where: { parent?: string; id?: string; ids?: string[]; light?: boolean; q?: string | null } = {}) {
  if (where.ids && !where.ids.length) return [];
  const vis = visibleTo(user, circles, 'n.');
  const cond = [`n.deleted_at IS NULL`, vis.sql];
  const params: unknown[] = [...vis.params];
  if (where.id) { cond.push(`n.note_id = ?`); params.push(where.id); }
  else if (where.ids) { cond.push(`n.note_id IN (${where.ids.map(() => '?').join(', ')})`); params.push(...where.ids); }
  else if (where.parent) { cond.push(`n.parent_ref = ?`); params.push(where.parent); }
  else cond.push(`n.parent_ref IS NULL`);
  if (where.q) {
    const like = `%${where.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    cond.push(`(n.title LIKE ? ESCAPE '\\' OR n.body_text LIKE ? ESCAPE '\\' OR n.tags_json LIKE ? ESCAPE '\\')`);
    params.push(like, like, like);
  }
  // under a parent the order is the hierarchy's own (meta.seq, then as written); elsewhere, the latest first
  const order = where.parent ? `COALESCE(json_extract(n.meta_json, '$.seq'), 1000000), n.created_at, n.note_id` : `n.updated_at DESC, n.note_id`;
  const notes = await query<NoteRow>(env.DB_CM, `${select(where.light ? 'none' : 'head')} WHERE ${cond.join(' AND ')} ORDER BY ${order} LIMIT 2000`, params);
  if (!notes.length) return [];
  // what hangs under each (sub-questions, notes), by kind — only for the cards that are shown
  const under: ChildCount[] = [];
  if (!where.light) {
    const ids = notes.map((n) => n.id);
    for (let i = 0; i < ids.length; i += 80) {
      const chunk = ids.slice(i, i + 80);
      under.push(...await query<ChildCount>(env.DB_CM,
        `SELECT parent_ref AS parent, json_extract(meta_json, '$.kind') AS kind, COUNT(*) AS n FROM cm_notes
          WHERE parent_ref IN (${chunk.map(() => '?').join(', ')}) AND deleted_at IS NULL GROUP BY parent_ref, json_extract(meta_json, '$.kind')`, chunk));
    }
  }
  const targets = await query<TargetRow>(env.DB_CM,
    `SELECT t.note_id, t.target_ref, t.relation_type FROM cm_note_targets t JOIN cm_notes n ON n.note_id = t.note_id
      WHERE ${cond.join(' AND ')} AND t.relation_type IN (${where.light ? `'series', 'episode'` : `'series', 'episode', 'source'`})`, params);
  const srcIds = [...new Set(targets.filter((t) => t.relation_type === 'source').map((t) => t.target_ref))];
  const sources = new Map<string, SourceRow>();
  for (let i = 0; i < srcIds.length; i += 80) {
    const chunk = srcIds.slice(i, i + 80);
    for (const s of await query<SourceRow>(env.DB_CM,
      `SELECT source_id, source_type, title, subtitle, meta_json FROM cm_sources WHERE source_id IN (${chunk.map(() => '?').join(', ')})`, chunk)) sources.set(s.source_id, s);
  }
  const people = peopleOf(user, circles);
  const items = notes.map((n) => itemOf(n, targets, sources, v, user, people, circles, under));
  return where.ids ? where.ids.map((id) => items.find((i) => i.id === id)).filter((i): i is ResearchItem => !!i) : items;
}

const count = <T>(xs: T[], f: (x: T) => boolean) => xs.filter(f).length;

/** How many entries a top-level note of a shelf kind really holds: a question bank is a tree (bank → sections →
 *  questions), so it counts its leaves, not itself. One small read of the tree's links; no text. */
async function leavesOf(env: ContentEnv, user: string, circles: Circle[], kinds: string[]): Promise<(id: string) => number> {
  if (!kinds.length) return () => 1;
  const vis = visibleTo(user, circles, 'n.');
  const rows = await query<{ id: string; parent: string }>(env.DB_CM,
    `SELECT n.note_id AS id, n.parent_ref AS parent FROM cm_notes n
      WHERE n.parent_ref IS NOT NULL AND n.deleted_at IS NULL AND ${vis.sql}
        AND json_extract(n.meta_json, '$.kind') IN (${kinds.map(() => '?').join(', ')}) LIMIT 5000`, [...vis.params, ...kinds]);
  const kids = new Map<string, string[]>();
  for (const r of rows) kids.set(r.parent, [...(kids.get(r.parent) ?? []), r.id]);
  const leaves = (id: string, depth = 0): number => {
    const below = kids.get(id);
    return !below || depth > 12 ? 1 : below.reduce((a, k) => a + leaves(k, depth + 1), 0);
  };
  return (id) => leaves(id);
}

/** Every question in these banks' trees, in their order: the leaves (a question that holds no other question), each
 *  with the bank it is from. A bank with nothing under it is a question by itself. */
async function leafRows(env: ContentEnv, user: string, circles: Circle[], v: Vocab, roots: ResearchItem[]) {
  const banks = new Map(roots.map((r) => [r.id, { title: r.title }]));
  if (!roots.length) return { rows: [] as { item: ResearchItem; bank: string }[], banks };
  const vis = visibleTo(user, circles, 'n.');
  const found = await query<{ id: string; bank: string }>(env.DB_CM,
    `WITH RECURSIVE t(id, bank, depth, path) AS (
       SELECT note_id, note_id, 0, '' FROM cm_notes WHERE note_id IN (${roots.map(() => '?').join(', ')})
       UNION ALL
       SELECT c.note_id, t.bank, t.depth + 1, t.path || printf('%06d', ifnull(json_extract(c.meta_json, '$.seq'), 999999)) || c.note_id || '/'
         FROM cm_notes c JOIN t ON c.parent_ref = t.id WHERE c.deleted_at IS NULL AND t.depth < 8)
     SELECT t.id, t.bank FROM t JOIN cm_notes n ON n.note_id = t.id
      WHERE t.depth > 0 AND n.deleted_at IS NULL AND ${vis.sql} AND json_extract(n.meta_json, '$.kind') = 'question'
        AND NOT EXISTS (SELECT 1 FROM cm_notes k WHERE k.parent_ref = n.note_id AND k.deleted_at IS NULL AND json_extract(k.meta_json, '$.kind') = 'question')
      ORDER BY t.bank, t.path LIMIT 2000`, [...roots.map((r) => r.id), ...vis.params]);
  const light = new Map((await itemsFor(env, user, circles, v, { ids: found.map((r) => r.id), light: true })).map((i) => [i.id, i]));
  // the banks in the order they were made, so a new question never moves a bank
  const made = await query<{ id: string }>(env.DB_CM,
    `SELECT note_id AS id FROM cm_notes WHERE note_id IN (${roots.map(() => '?').join(', ')}) ORDER BY created_at, note_id`, roots.map((r) => r.id));
  const order = new Map(made.map((r, i) => [r.id, i]));
  const rows = [...roots.filter((r) => !found.some((x) => x.bank === r.id)).map((r) => ({ item: r, bank: r.id })),
    ...found.map((r) => ({ item: light.get(r.id)!, bank: r.bank })).filter((r) => r.item)]
    .sort((a, b) => (order.get(a.bank) ?? 0) - (order.get(b.bank) ?? 0));
  return { rows, banks: new Map(made.filter((r) => banks.has(r.id)).map((r): [string, { title: string }] => [r.id, banks.get(r.id)!])) };
}

/** The home cut down to the owner's picks: an episode (everything filed to it), or a shelf read as a table. */
function pinCards(pins: KindRow[], all: ResearchItem[], shelves: KindRow[], leaves: (id: string) => number, v: Vocab, scope: string,
  pages: Map<string, number> = new Map()): Card[] {
  return pins.flatMap((pin): Card[] => {
    if (pin.key.startsWith('episode:')) {
      const ref = pin.key.slice('episode:'.length);
      const ep = v.eps.find((e) => e.ref === ref);
      if (!ep) return [];
      const held = all.filter((i) => i.episode === ref);
      return [{ key: pin.key, title: pin.title, titleAr: pin.title_ar, icon: pin.icon ?? 'film', accent: pin.accent,
        // a card counts once: an episode of three cards says 3
        subtitle: pin.hint ?? ep.title, count: held.reduce((a, i) => a + (i.card == null && shelves.some((x) => x.key === i.kind) ? leaves(i.id) : 1), 0) + (pages.get(ref) ?? 0),
        target: { by: 'series', domain: scope, series: ep.series, episode: ref }, rows: [] }];
    }
    if (pin.key.startsWith('shelf:')) {
      const kind = pin.key.slice('shelf:'.length);
      const shelf = shelves.find((x) => x.key === kind);
      // the Question bank counts episodes' banks only, as it shows them (owner 2026-12-12: "No outside but per episode")
      const held = all.filter((i) => i.kind === kind && (kind !== 'question' || !!i.episode));
      return [{ key: pin.key, title: pin.title || shelf?.title || kind, titleAr: pin.title_ar ?? shelf?.title_ar ?? null,
        icon: pin.icon ?? shelf?.icon ?? null, accent: pin.accent ?? shelf?.accent ?? null, subtitle: pin.hint ?? null,
        count: held.reduce((a, i) => a + leaves(i.id), 0), target: { by: 'domain', domain: scope, kind, view: 'table' }, rows: [] }];
    }
    return [];
  });
}

/** An episode's pages kept in Worldview's own database (owner 2026-12-12: "all episode research in WV, all data in
 *  the WV db"): the worldview worker lists them (GET /wv/research/episode/:ref), with the caller's own sign-in, and they
 *  come here as entries of kind 'page', opened through /cm/research/note/:id like any other. None when it can't be asked. */
interface WvPage { id: string; title: string; subtitle: string | null; lede: string | null; icon: string; kind: string;
  authorId: string; authorName: string; mine: boolean; sharedWith: string | null; updatedAt: string; minutes: number; seq?: number;
  /** A page that is a screen of its own (the References hub) names where it opens. */
  opens?: string | null;
  /** A recorded discussion, and whether Claude has read it. */
  discussion?: { analysed: boolean } }
const WV_PAGE = /^wv-page:/;
const QR_PAGE = /^qr-page:/;
/** Where an episode's research is kept, by its series: a Qurʾān episode in the Qurʾān's database, the rest in
 *  Worldview's (owner 2026-12-18: "same structure for both"). */
const pagesHome = (env: ContentEnv, episode: string): { fetcher: Fetcher | undefined; base: string } =>
  /^EP:dz-qr:/.test(episode) ? { fetcher: env.QURAN, base: 'https://km-quran/qr' } : { fetcher: env.WORLDVIEW, base: 'https://km-worldview/wv' };
async function wvPages(req: Request, env: ContentEnv, episode: string): Promise<WvPage[]> {
  const home = pagesHome(env, episode);
  if (!home.fetcher) return [];
  try {
    const r = await home.fetcher.fetch(new Request(`${home.base}/research/episode/${encodeURIComponent(episode)}`,
      { headers: { Authorization: req.headers.get('Authorization') ?? '', 'X-KM-User-Id': req.headers.get('X-KM-User-Id') ?? '' } }));
    if (!r.ok) return [];
    const body = (await r.json()) as { data?: { pages?: WvPage[] } };
    return Array.isArray(body.data?.pages) ? body.data!.pages! : [];
  } catch { return []; }
}
/** The episode's way from topic to recording, the same six steps for every subject (owner 2026-12-18: "Select topic,
 *  research, log discussions, Claude's analysis, master flow, discuss on the master flow until fluent, then record"),
 *  each done or not by what is filed to the episode. */
export interface EpisodeStep { n: number; key: string; title: string; hint: string; done: boolean; count: number | null }
export function episodeSteps(pages: WvPage[], own: { kind: string }[] = []): EpisodeStep[] {
  const has = (re: RegExp) => pages.filter((p) => re.test(`${p.id} ${p.kind}`));
  // the episode's own Research notes count too: its Question bank and sources are research, "Master the flow" (kind master) the flow
  const ownResearch = own.filter((i) => !['master', 'deck'].includes(i.kind));
  const talks = pages.filter((p) => p.discussion);
  const analysed = talks.filter((p) => p.discussion?.analysed);
  const research = [...pages.filter((p) => !p.discussion && !/:(topic|master-flow|prep-sheet|talking-points|record)/.test(p.id)), ...ownResearch];
  const flow = [...has(/:(master-flow|prep-sheet)\b|Master flow/i), ...own.filter((i) => i.kind === 'master')];
  const recorded = has(/:record\b|Recorded/i);
  return [
    { n: 1, key: 'topic', title: 'Topic', hint: 'What the episode asks, and the passages or texts it reads', done: pages.length + own.length > 0, count: null },
    { n: 2, key: 'research', title: 'Research', hint: 'Sources, references, clips and notes', done: research.length > 0, count: research.length || null },
    { n: 3, key: 'discussions', title: 'Discussions', hint: 'Each raw talk, logged with its text', done: talks.length > 0, count: talks.length || null },
    { n: 4, key: 'analysis', title: "Claude's analysis", hint: 'Weak points, the flow of the arguments, what to keep', done: talks.length > 0 && analysed.length === talks.length, count: analysed.length || null },
    { n: 5, key: 'flow', title: 'Master flow', hint: 'The questions in order, with what to say', done: flow.length > 0, count: null },
    { n: 6, key: 'record', title: 'Practise, then record', hint: 'Talk the master flow until fluent, then record', done: recorded.length > 0, count: null },
  ];
}

function pageItem(p: WvPage, episode: string, v: Vocab, domain: string | null): ResearchItem {
  const ep = v.eps.find((e) => e.ref === episode) ?? null;
  const ser = ep ? v.series.find((s) => s.id === ep.series) ?? null : null;
  const dom = v.subjects.find((d) => d.key === (domain ?? ser?.domain)) ?? null;
  return {
    id: p.id, kind: 'page', kindTitle: p.kind, kindIcon: p.icon, title: p.title, lede: p.subtitle ?? p.lede,
    domain: dom?.key ?? null, domainTitle: dom?.title ?? null, group: null, groupTitle: null,
    authorId: p.authorId, authorName: p.authorName, mine: p.mine, sharedWith: p.sharedWith,
    series: ser?.id ?? null, seriesTitle: ser?.title ?? null, episode, episodeTitle: ep?.title ?? null, source: null,
    tags: [], children: 0, accent: dom?.accent ?? null, updatedAt: p.updatedAt,
    line: [ep?.title, `${p.minutes} min`].filter(Boolean).join(' · '),
    facts: [{ key: 'owner', label: 'Belongs to', value: p.mine ? 'Me' : p.authorName, icon: 'person' },
      ...(p.sharedWith ? [{ key: 'workspace', label: 'Workspace', value: shortName(p.sharedWith), icon: 'person.2' }] : []),
      /^EP:dz-qr:/.test(episode) ? { key: 'kept', label: 'Kept in', value: 'Qurʾān', icon: 'book' } : { key: 'kept', label: 'Kept in', value: 'Worldview', icon: 'globe' }],
    refs: [], parts: null, drill: false, parent: null, card: typeof p.seq === 'number' ? p.seq : null,
    ...(p.opens ? { opens: p.opens } : {}),
  };
}

/** "The rest": what is filed under a subject but no sub-domain, or a series but no episode. */
export const NONE = '_none';
const GENERAL = 'General';

/** Where a card leads: the filter of the screen it opens. */
interface Target { by: string; domain?: string; group?: string; kind?: string; series?: string; episode?: string; person?: string; view?: string }
interface Card { key: string; title: string; titleAr: string | null; subtitle: string | null; icon: string | null; accent: string | null; count: number; target: Target; rows: never[] }
type Dim = 'domain' | 'group' | 'kind' | 'series' | 'episode' | 'person';

const groupOf = (i: ResearchItem, v: Vocab) => (i.group && v.groups.some((g) => g.domain === i.domain && g.key === i.group) ? i.group : NONE);
const domainOf = (i: ResearchItem, v: Vocab) => (v.subjects.some((d) => d.key === i.domain) ? i.domain! : NONE);

/** The steps the reader drills through, for each way of grouping: every step is a screen of cards, the last is the entries. */
export const stepsOf = (by: string): Dim[] => (by === 'series' ? ['series', 'episode'] : by === 'kind' ? ['kind'] : by === 'person' ? ['person'] : ['domain', 'group', 'kind']);

const valueOf = (i: ResearchItem, dim: Dim, v: Vocab): string =>
  dim === 'domain' ? domainOf(i, v) : dim === 'group' ? groupOf(i, v) : dim === 'kind' ? i.kind
    : dim === 'series' ? i.series ?? NONE : dim === 'episode' ? i.episode ?? NONE : i.mine ? 'me' : i.authorId;

/** The values of one step among these entries, in the vocabulary's order ("the rest" last). */
function valuesOf(items: ResearchItem[], dim: Dim, v: Vocab): string[] {
  const seen = [...new Set(items.map((i) => valueOf(i, dim, v)))];
  const order: string[] = dim === 'domain' ? v.subjects.map((d) => d.key) : dim === 'group' ? v.groups.map((g) => g.key)
    : dim === 'kind' ? v.kinds.map((k) => k.key) : dim === 'series' ? v.series.map((x) => x.id) : dim === 'episode' ? v.eps.map((e) => e.ref) : ['me'];
  const rank = (x: string) => (x === NONE ? 1e9 : order.includes(x) ? order.indexOf(x) : 1e6);
  return seen.sort((a, b) => rank(a) - rank(b));
}

/** What one value of a step is called and looks like. */
function nameOf(dim: Dim, value: string, list: ResearchItem[], v: Vocab): Pick<Card, 'title' | 'titleAr' | 'icon' | 'accent'> & { hint: string | null } {
  const none = { titleAr: null, icon: 'tray', accent: null, hint: null };
  if (dim === 'domain') { const d = v.subjects.find((x) => x.key === value); return d ? { title: d.title, titleAr: d.title_ar, icon: d.icon, accent: d.accent, hint: null } : { title: 'Unsorted', ...none }; }
  if (dim === 'group') { const g = v.groups.find((x) => x.key === value && x.domain === list[0]?.domain); return g ? { title: g.title, titleAr: g.title_ar, icon: g.icon, accent: g.accent, hint: null } : { title: GENERAL, ...none }; }
  if (dim === 'kind') { const k = v.kinds.find((x) => x.key === value); return { title: plural(k?.title ?? list[0]?.kindTitle ?? value), titleAr: k?.title_ar ?? null, icon: k?.icon ?? 'doc.text', accent: k?.accent ?? null, hint: k?.hint ?? null }; }
  if (dim === 'series') { const x = v.series.find((y) => y.id === value); return x ? { title: x.title, titleAr: x.title_ar, icon: 'rectangle.stack', accent: null, hint: null } : { title: 'Not in a series', ...none }; }
  if (dim === 'episode') { const e = v.eps.find((y) => y.ref === value); return e ? { title: e.title, titleAr: null, icon: 'film', accent: null, hint: null } : { title: GENERAL, ...none }; }
  return { title: list[0]?.authorName ?? 'Someone', titleAr: null, icon: 'person.fill', accent: null, hint: null };
}

/** The next step that still splits these entries (a step with one value is passed over), or null: show the entries. */
export function nextStep(items: ResearchItem[], steps: Dim[], picked: Partial<Record<Dim, string | null>>, v: Vocab): Dim | null {
  for (const d of steps) if (!picked[d] && valuesOf(items, d, v).length > 1) return d;
  return null;
}

/** What a card holds, in one line: the values of the step after it, with their counts. */
function insideOf(list: ResearchItem[], steps: Dim[], picked: Partial<Record<Dim, string | null>>, v: Vocab): string | null {
  const after = nextStep(list, steps, picked, v);
  if (!after) return null;
  const parts = valuesOf(list, after, v).map((x) => {
    const sub = list.filter((i) => valueOf(i, after, v) === x);
    return `${nameOf(after, x, sub, v).title} ${sub.length}`;
  });
  return `${parts.slice(0, 4).join(' · ')}${parts.length > 4 ? ' …' : ''}`;
}

/** One screen of cards: a card per value of the step, each saying what is inside it (the step after). */
export function cardsOf(items: ResearchItem[], step: Dim, steps: Dim[], picked: Partial<Record<Dim, string | null>>, by: string, v: Vocab): Card[] {
  const base: Target = { by };
  for (const d of ['domain', 'group', 'kind', 'series', 'episode', 'person'] as Dim[]) if (picked[d]) base[d] = picked[d]!;
  return valuesOf(items, step, v).map((value) => {
    const list = items.filter((i) => valueOf(i, step, v) === value);
    const name = nameOf(step, value, list, v);
    return {
      key: `${step}:${value}`, title: name.title, titleAr: name.titleAr, icon: name.icon, accent: name.accent,
      subtitle: insideOf(list, steps, { ...picked, [step]: value }, v) ?? name.hint,
      count: list.length, target: { ...base, [step]: value }, rows: [],
    };
  });
}

export function researchRoutes(router: Router<ContentEnv>) {

  // only the hub's own words (its cm_note_domain row), for the card that leads to it
  router.get('/cm/research/head', async (req, env) => {
    if (!req.headers.get('X-KM-User-Id')) return unauthorized('Sign in required');
    const h = await queryOne<DomainRow>(env.DB_CM, `SELECT domain_key AS key, title, title_ar, subtitle, accent, icon, status FROM cm_note_domain WHERE domain_key = ?`, [HUB]);
    return h ? ok({ title: h.title, titleAr: h.title_ar, subtitle: h.subtitle, accent: h.accent, icon: h.icon }) : notFound('research hub');
  });

  // the hub, one screen at a time. Each step is a screen of cards (subject → sub-domain → kind; series → episode; kind;
  // person); a step that would hold one card is passed over; after the last step (or on a search) the screen is the
  // entries themselves, a page at a time, with chips to narrow them.
  router.get('/cm/research', async (req, env) => {
    const user = req.headers.get('X-KM-User-Id');
    if (!user) return unauthorized('Sign in required');
    const url = new URL(req.url);
    const p = (k: string) => strOf(url.searchParams.get(k));
    const circles = await circlesOf(req, env);
    const v = await vocabulary(env, user, circles);
    // a hub opened from inside one subject (Worldview's Research) shows that subject only
    const scope = v.subjects.find((d) => d.key === p('scope')) ?? null;
    const everything = await itemsFor(env, user, circles, v, { light: true, q: p('q') });
    const all = scope ? everything.filter((i) => i.domain === scope.key) : everything;
    const by = ['domain', 'series', 'kind', 'person'].includes(p('by') ?? '') ? p('by')! : 'domain';
    const f = { domain: scope?.key ?? p('domain'), group: p('group'), kind: p('kind'), series: p('series'), episode: p('episode'), person: p('person'), q: p('q') };
    const home = !Object.entries(f).some(([k, x]) => x && !(scope && k === 'domain'));
    // everything but the kind and person chips: the list those chips count over
    const steps = stepsOf(by);
    const isPerson = (i: ResearchItem, who: string) => (who === 'me' ? i.mine : who === 'shared' ? !!i.sharedWith : i.authorId === who);
    const inPlace = (i: ResearchItem) =>
      (!f.domain || domainOf(i, v) === f.domain) && (!f.group || groupOf(i, v) === f.group)
      && (!f.series || (i.series ?? NONE) === f.series) && (!f.episode || (i.episode ?? NONE) === f.episode);
    // by subject, a kind with a card of its own on the home (Brainstorming, the Question bank) is kept out of the
    // sub-domains: it is reached through its card (or a search), and drills by sub-domain from there
    const shelves = by === 'domain' || by === 'series' ? v.shelves : [];
    const shelf = shelves.find((x) => x.key === f.kind) ?? null;
    const shelved = (i: ResearchItem) => !f.kind && !f.q && shelves.some((x) => x.key === i.kind);
    const items = all.filter((i) => inPlace(i) && !shelved(i) && (!f.kind || i.kind === f.kind) && (!f.person || isPerson(i, f.person)));
    // what the chips count over: this screen's entries before the chips themselves narrow them (a kind or a person
    // that is one of the steps is not a chip, so it stays applied)
    const placed = all.filter((i) => inPlace(i) && !shelved(i) && (!steps.includes('kind') || !f.kind || i.kind === f.kind) && (!steps.includes('person') || !f.person || isPerson(i, f.person)));
    const nodeId = p('parent');
    // a shelf read as a table (the Question bank): every question in its trees, one row each — the leaves, not the
    // banks and sections that hold them — with a chip per bank on top
    // a subject with picks is read the minimal way on every screen (owner 2026-12-05: "remove all friction", "taps so
    // many"): no sorting tabs, no search, no cards below the home — a place (an episode, a series) or a Question bank
    // is one screen: its questions as a table, its other notes under it, each opening at a tap
    const picked = scope
      ? await query<KindRow>(env.DB_CM, `SELECT stage_key AS key, title, title_ar, hint, empty_text, accent, icon FROM cm_note_stage WHERE domain_key = ? ORDER BY sort_order`, [PINS + scope.key])
      : [];
    const minimal = picked.length > 0;
    const flat = minimal && !nodeId && !f.q && !home && !f.group && !f.person && (!f.kind || f.kind === 'question');
    const rowsRead = (p('view') === 'table' && f.kind && !nodeId) || flat
      ? await leafRows(env, user, circles, v, f.kind ? items : all.filter((i) => inPlace(i) && i.kind === 'question' && i.card == null)) : null;
    // the Question bank holds episodes' banks only (owner 2026-12-12: "No outside but per episode"): a bank that is
    // no episode's stays where it is, out of the bank
    const ofEpisode = (id: string) => !!all.find((i) => i.id === id)?.episode;
    const table = rowsRead && f.kind === 'question'
      ? { rows: rowsRead.rows.filter((r) => ofEpisode(r.bank)), banks: new Map([...rowsRead.banks].filter(([id]) => ofEpisode(id))) } : rowsRead;
    // a place's other notes, and its cards (a question bank that is a card is one of them, not rows of the table)
    // on a home cut down to picks, what is filed to a picked episode lives inside that episode's card, never beside it
    // (owner 2026-12-19: "Why final is outside" — the Final card showed on the home as well as in Ep1)
    const pinnedEp = new Set(home ? picked.filter((x) => x.key.startsWith('episode:')).map((x) => x.key.slice('episode:'.length)) : []);
    const others = flat && !f.kind ? all.filter((i) => inPlace(i) && (i.kind !== 'question' || i.card != null)
      && !(i.episode && pinnedEp.has(i.episode))) : [];
    const bank = p('bank');
    // a place: the home, a subject, a series or an episode, before a sub-domain, kind, person or search is picked
    const place = !nodeId && !f.group && !f.kind && !f.person && !f.q;
    // every series comes as a card by itself, and every episode inside it, whether or not anything is logged there yet:
    // a series belongs to the subject its row names (a series that names none shows only where every subject does)
    const seriesHere = v.series.filter((x) => (!f.domain || x.domain === f.domain));
    const auto: 'series' | 'episode' | null = by !== 'series' || !place ? null
      : !f.series ? (seriesHere.length ? 'series' : null)
        : !f.episode && v.eps.some((e) => e.series === f.series) ? 'episode' : null;
    const step = f.q || nodeId || table ? null : auto ?? nextStep(items, steps, f, v);
    // the entries come a page at a time: only the ones on this page are read in full
    const limit = Math.min(Math.max(Number(p('limit')) || 30, 1), 100);
    const offset = Math.max(Number(p('offset')) || 0, 0);
    const people = peopleOf(user, circles);

    // one entry as a screen of its own: what hangs under it (sub-questions, attached notes), in the hierarchy's order
    let node: (ResearchItem & { body: string }) | null = null;
    let under: ResearchItem[] = [];
    const trail: { id: string; title: string }[] = [];
    if (nodeId) {
      const [n] = await itemsFor(env, user, circles, v, { id: nodeId });
      if (!n) return notFound(`note ${nodeId}`);
      const text = await queryOne<{ body: string }>(env.DB_CM, `SELECT substr(body_text, 1, 8000) AS body FROM cm_notes WHERE note_id = ?`, [nodeId]);
      // its head says what it is in a paragraph; the rest is its page ("Read as a page"), not shown twice
      node = { ...n, body: (text?.body ?? '').trim().split(/\n(?=#|```|::|- |\d+\. )/)[0].trim() };
      under = await itemsFor(env, user, circles, v, { parent: nodeId, light: true });
      // the way back up: its parents, the top one first
      const vis = visibleTo(user, circles, 'n.');
      for (let up = n.parent, hops = 0; up && hops < 8; hops++) {
        const a = await queryOne<{ id: string; title: string | null; parent: string | null }>(env.DB_CM,
          `SELECT n.note_id AS id, n.title, n.parent_ref AS parent FROM cm_notes n WHERE n.note_id = ? AND n.deleted_at IS NULL AND ${vis.sql}`, [up, ...vis.params]);
        if (!a) break;
        trail.unshift({ id: a.id, title: a.title ?? 'Untitled' });
        up = a.parent;
      }
    }
    // the whole Question bank holding several banks lists the banks themselves (owner 2026-12-12: "Episode 1 Questions
    // parent, child questions"): each opens its own page, its questions numbered under it; an episode or a bank picked
    // narrows it to one bank, read as its questions
    const asBanks = !!table && !bank && !f.episode && f.kind === 'question' && table.banks.size > 0;
    const bankItems = asBanks ? [...table!.banks.keys()].map((id) => all.find((i) => i.id === id)).filter((i): i is ResearchItem => !!i) : [];
    // a question bank's own page: its questions as the numbered table, each with its own line
    const bankPage = !!node && node.kind === 'question' && under.some((i) => i.kind === 'question');
    // on a bank's page its questions are the table; anything else under it (what to be careful of) is a row under the table
    const aside = bankPage ? under.filter((i) => i.kind !== 'question') : [];
    const list = nodeId ? (bankPage ? under.filter((i) => i.kind === 'question') : under) : asBanks ? bankItems : table ? table.rows.filter((r) => !bank || r.bank === bank).map((r) => r.item) : items;
    const shown = step ? [] : list.slice(offset, offset + limit).map((i) => i.id);
    const read = new Map((await itemsFor(env, user, circles, v, { ids: shown })).map((i) => [i.id, i]));
    // in the list's own order; a table row says which bank it is from
    const page = shown.map((id) => read.get(id)).filter((i): i is ResearchItem => !!i)
      .map((i) => (asBanks ? { ...i, drill: true, line: `${count(table!.rows, (r) => r.bank === i.id)} questions` }
        : table ? { ...i, line: (bank || table.banks.size === 1) && i.line ? i.line : table.banks.get(table.rows.find((r) => r.item.id === i.id)!.bank)?.title ?? i.line } : i))
      // minimal: an entry with nothing under it opens straight in the reader, not on a screen of its own first
      .map((i) => (minimal && !asBanks ? { ...i, drill: i.children > 0 } : i));
    const own = others.length ? (await itemsFor(env, user, circles, v, { ids: others.map((i) => i.id) })).map((i) => ({ ...i, drill: i.children > 0 })) : [];
    // an episode's place: its pages kept in Worldview come first (the preparation sheet, the talking points, the hub, …)
    const wvRaw = flat && !f.kind && f.episode ? await wvPages(req, env, f.episode) : [];
    const wv = wvRaw.map((p) => pageItem(p, f.episode!, v, scope?.key ?? null));
    // the episode's six steps, topic to recording, for any episode picked
    const epSteps = flat && !f.kind && f.episode && f.episode !== NONE ? episodeSteps(wvRaw, all.filter((i) => i.episode === f.episode && !i.parent)) : null;
    // an episode's cards in their places (Master · Resources · Questions), then its other notes as they were
    // on its episode's screen a card is named by what it is ("Questions", not "Questions · Framework and Lenses")
    const notes = [...wv, ...own, ...aside.map((i) => ({ ...i, drill: i.children > 0 }))].sort((a, b) => (a.card ?? 1e6) - (b.card ?? 1e6))
      .map((n) => (n.card != null ? { ...n, title: n.title.split(' · ')[0] } : n));
    const cardsHere = notes.filter((n) => n.card != null);

    // a step passed over because these entries share one value still says where the reader is (Worldview, when all
    // of it is Worldview): it names the screen and files a quick log, though it was never picked
    const at = { ...f };
    for (const d of steps) {
      if (at[d]) continue;
      const vals = valuesOf(items, d, v);
      if (vals.length !== 1) break;
      if (vals[0] !== NONE) at[d] = vals[0];
    }
    // a kind with a card of its own shows that card at every place (the home, a subject, a series, an episode) until
    // a sub-domain, kind, person or search is picked: an episode's screen opens with its own Question bank
    const leaves = place && shelves.length ? await leavesOf(env, user, circles, shelves.map((x) => x.key)) : () => 1;
    const pins = home && place && by === 'domain' ? picked : [];
    // a pinned episode counts its Worldview pages with its notes
    const pinPages = new Map(await Promise.all(pins.filter((x) => x.key.startsWith('episode:'))
      .map(async (x): Promise<[string, number]> => [x.key.slice('episode:'.length), (await wvPages(req, env, x.key.slice('episode:'.length))).length])));
    // a series' or an episode's card, from the series themselves: it counts everything filed there (a bank by its questions)
    const held = all.filter(inPlace);
    const autoCards = (dim: 'series' | 'episode', values: string[], to: string): Card[] => {
      const extra = valuesOf(held, dim, v).filter((x) => !values.includes(x) && (x === NONE || dim === 'episode'));
      const base: Target = { by: to };
      for (const d of ['domain', 'series'] as const) if (f[d]) base[d] = f[d]!;
      return [...values, ...extra].map((value) => {
        const list = held.filter((i) => valueOf(i, dim, v) === value);
        const name = nameOf(dim, value, list, v);
        const eps = dim === 'series' ? v.eps.filter((e) => e.series === value).length : 0;
        const sub = dim === 'series' ? v.series.find((x) => x.id === value) : null;
        return {
          key: `${dim}:${value}`, title: name.title, titleAr: name.titleAr, icon: name.icon,
          accent: name.accent ?? v.subjects.find((d) => d.key === sub?.domain)?.accent ?? null,
          subtitle: eps ? `${eps} ${eps === 1 ? 'episode' : 'episodes'}` : null,
          count: list.reduce((a, i) => a + (shelves.some((x) => x.key === i.kind) ? leaves(i.id) : 1), 0),
          target: { ...base, [dim]: value }, rows: [],
        };
      }).filter((c) => !c.key.endsWith(`:${NONE}`) || c.count > 0);
    };
    const dom = v.subjects.find((d) => d.key === at.domain);
    const grp = v.groups.find((g) => g.domain === at.domain && g.key === at.group);
    const ser = v.series.find((s) => s.id === at.series);
    const kindRow = v.kinds.find((k) => k.key === at.kind);
    const names = [
      scope ? null : dom?.title ?? (at.domain === NONE ? 'Unsorted' : null), grp?.title ?? (at.group === NONE ? GENERAL : null),
      ser?.title ?? (at.series === NONE ? 'Not in a series' : null),
      at.episode ? v.eps.find((e) => e.ref === at.episode)?.title ?? (at.episode === NONE ? GENERAL : null) : null,
      steps.includes('person') && at.person ? (at.person === 'me' ? 'Me' : people.get(at.person) ?? null) : null,
      shelf ? null : at.kind && steps.includes('kind') ? plural(kindRow?.title ?? placed.find((i) => i.kind === at.kind)?.kindTitle ?? at.kind) : null,
      f.q ? `“${f.q}”` : null,
    ].filter(Boolean) as string[];
    if (shelf) names.unshift(shelf.title);

    // chips narrow a list by what is in it; none when there is only one of a thing, or when that is what was picked
    const chips: { param: string; value: string; title: string; icon: string | null; count: number }[] = [];
    if (table && !asBanks) {
      if (table.banks.size > 1) {
        for (const [id, b] of table.banks) chips.push({ param: 'bank', value: id, title: b.title, icon: null, count: count(table.rows, (r) => r.bank === id) });
      }
    } else if (!step) {
      const kindsIn = [...new Set(placed.map((i) => i.kind))];
      if (!steps.includes('kind') && kindsIn.length > 1) {
        for (const k of kindsIn) {
          const row = v.kinds.find((x) => x.key === k);
          const first = placed.find((i) => i.kind === k)!;
          chips.push({ param: 'kind', value: k, title: row?.title ?? first.kindTitle, icon: row?.icon ?? null, count: count(placed, (i) => i.kind === k) });
        }
      }
      const authors = [...new Set(placed.map((i) => i.authorId))];
      if (!steps.includes('person') && authors.length > 1) {
        for (const a of authors) {
          const first = placed.find((i) => i.authorId === a)!;
          chips.push({ param: 'person', value: first.mine ? 'me' : a, title: first.authorName, icon: 'person.fill', count: count(placed, (i) => i.authorId === a) });
        }
      }
    }

    return ok({
      hub: v.hub ? { title: v.hub.title, titleAr: v.hub.title_ar, subtitle: v.hub.subtitle, accent: v.hub.accent, icon: v.hub.icon } : null,
      groupings: [
        { key: 'domain', title: 'Subject' }, { key: 'series', title: 'Series' }, { key: 'kind', title: 'Kind' }, { key: 'person', title: 'Person' },
      ],
      by,
      scope: scope?.key ?? null,
      // where the reader is: the home, or one list and what it is called
      level: node ? {
        home: false, title: node.title, titleAr: null, subtitle: node.parts ?? node.kindTitle,
        icon: v.kinds.find((k) => k.key === node!.kind)?.icon ?? null, accent: node.accent,
      } : {
        home,
        title: home ? v.hub?.title ?? 'Research'
          : (minimal ? [f.kind ? shelf?.title : null, at.episode ? v.eps.find((e) => e.ref === at.episode)?.title : ser?.title].filter(Boolean).join(' · ') : '')
            || names.join(' · ') || 'Research',
        titleAr: home ? v.hub?.title_ar ?? null : (grp ? null : dom?.title_ar ?? null),
        subtitle: home ? v.hub?.subtitle ?? null : table && !list.length && cardsHere.length ? cardsHere.map((n) => n.title.split(' · ')[0]).join(' · ') : asBanks ? `${list.length} ${list.length === 1 ? 'episode' : 'episodes'} · ${table!.rows.length} questions` : table ? [`${list.length} ${list.length === 1 ? 'question' : 'questions'}`, wv.length ? `${wv.length} ${wv.length === 1 ? 'page' : 'pages'}` : null, own.length ? `${own.length} ${own.length === 1 ? 'note' : 'notes'}` : null].filter(Boolean).join(' · ') : `${items.length} ${items.length === 1 ? 'entry' : 'entries'}`,
        icon: shelf?.icon ?? grp?.icon ?? dom?.icon ?? kindRow?.icon ?? null,
        accent: shelf?.accent ?? grp?.accent ?? dom?.accent ?? kindRow?.accent ?? v.hub?.accent ?? null,
      },
      // the entry this screen is, with its text and references, and the way back up to the top of its tree
      node, trail,
      // how a quick log opens from here: filed where the reader is
      defaults: node ? {
        // under a question that already holds questions, the next thing is another question; otherwise a note on it
        kind: node.kind === 'question' && under.some((i) => i.kind === 'question') ? 'question' : v.kinds.some((k) => k.key === 'note') ? 'note' : null,
        domain: null, group: null, series: null, episode: null,
      } : {
        kind: at.kind && v.kinds.some((k) => k.key === at.kind) ? at.kind : null,
        domain: dom?.key ?? (ser?.domain && v.subjects.some((d) => d.key === ser.domain) ? ser.domain : null),
        group: grp?.key ?? (ser?.category && (!dom || dom.key === ser.domain) && !at.group && v.groups.some((g) => g.domain === ser.domain && g.key === ser.category) ? ser.category : null),
        series: ser?.id ?? null,
        episode: at.episode && at.episode !== NONE && v.eps.some((e) => e.ref === at.episode) ? at.episode : null,
      },
      circles: circles.map((c) => ({ id: c.id, title: c.title, members: c.members })),
      facets: {
        domains: v.subjects.filter((d) => !scope || d.key === scope.key).map((d) => ({ key: d.key, title: d.title, titleAr: d.title_ar, icon: d.icon, accent: d.accent, count: count(all, (i) => i.domain === d.key) })),
        groups: v.groups.filter((g) => (scope ? g.domain === scope.key : v.subjects.some((d) => d.key === g.domain)))
          .map((g) => ({ domain: g.domain, key: g.key, title: g.title, icon: g.icon, accent: g.accent, count: count(all, (i) => i.domain === g.domain && i.group === g.key) })),
        kinds: v.kinds.map((k) => ({ key: k.key, title: k.title, icon: k.icon, accent: k.accent, hint: k.hint, takesSource: k.key === SOURCE_KIND, count: count(all, (i) => i.kind === k.key) })),
        sourceTypes: SOURCE_TYPES, refTypes: REF_TYPES,
        series: v.series.map((s) => ({ id: s.id, title: s.title, count: count(all, (i) => i.series === s.id),
          episodes: v.eps.filter((e) => e.series === s.id).map((e) => ({ ref: e.ref, no: e.no, title: e.title, count: count(all, (i) => i.episode === e.ref) })) })),
        people: [{ id: 'me', name: 'Me', count: count(all, (i) => i.mine) },
          ...[...people].filter(([id]) => id !== user).map(([id, name]) => ({ id, name, count: count(all, (i) => i.authorId === id) }))],
      },
      total: list.length,
      layout: table || bankPage ? 'table' : null,
      minimal,
      // minimal: a place's other notes, under its questions
      notes,
      // an episode's way from topic to recording (episodeSteps)
      steps: epSteps,
      // the episode in Studio, to go back to it
      studio: epSteps && f.episode ? `com.kmaps.app://studio/episode/${encodeURIComponent(f.episode)}` : null,
      cards: pins.length ? pinCards(pins, all, shelves, leaves, v, scope!.key, pinPages) : table ? [] : [
        ...(place ? shelves.map((x) => {
          const held = all.filter((i) => inPlace(i) && i.kind === x.key);
          return { key: `shelf:${x.key}`, title: x.title, titleAr: x.title_ar, icon: x.icon, accent: x.accent,
            subtitle: insideOf(held, steps, { ...f, kind: x.key }, v) ?? x.hint, count: held.reduce((a, i) => a + leaves(i.id), 0),
            target: { by, kind: x.key, ...(x.key === 'question' ? { view: 'table' } : {}), ...(f.domain ? { domain: f.domain } : {}), ...(f.series ? { series: f.series } : {}), ...(f.episode ? { episode: f.episode } : {}) }, rows: [] };
        }).filter((c) => c.count > 0) : []),
        // by subject, a place opens with its series as cards (after Brainstorming and the Question bank)
        ...(place && by === 'domain' && !f.series && !f.episode ? autoCards('series', seriesHere.map((x) => x.id), 'series').filter((c) => !c.key.endsWith(`:${NONE}`)) : []),
        ...(auto ? autoCards(auto, auto === 'series' ? seriesHere.map((x) => x.id) : v.eps.filter((e) => e.series === f.series).map((e) => e.ref), by)
          : step ? cardsOf(items, step, steps, f, by, v) : []),
      ],
      chips: nodeId ? [] : chips,
      items: page,
      nextOffset: !step && offset + limit < list.length ? offset + limit : null,
    });
  });

  // one note as the one reader reads it: its head, its body, its source, and its threads (each with who wrote it)
  router.get('/cm/research/note/:id', async (req, env, { id }) => {
    const user = req.headers.get('X-KM-User-Id');
    if (!user) return unauthorized('Sign in required');
    // an episode's page kept in Worldview: Worldview reads it out, as the caller may see it
    if (WV_PAGE.test(id) || QR_PAGE.test(id)) {
      const [fetcher, base] = QR_PAGE.test(id) ? [env.QURAN, 'https://km-quran/qr'] : [env.WORLDVIEW, 'https://km-worldview/wv'];
      if (!fetcher) return notFound(`page ${id}`);
      return fetcher.fetch(new Request(`${base}/research/page/${encodeURIComponent(id)}`,
        { headers: { Authorization: req.headers.get('Authorization') ?? '', 'X-KM-User-Id': user } }));
    }
    const circles = await circlesOf(req, env);
    const v = await vocabulary(env, user, circles);
    const [item] = await itemsFor(env, user, circles, v, { id });
    if (!item) return notFound(`note ${id}`);
    const row = await queryOne<{ body: string }>(env.DB_CM, `SELECT body_text AS body FROM cm_notes WHERE note_id = ?`, [id]);
    const threads = await itemsFor(env, user, circles, v, { parent: id });
    const threadBodies = threads.length
      ? await query<{ id: string; body: string }>(env.DB_CM,
        `SELECT note_id AS id, body_text AS body FROM cm_notes WHERE note_id IN (${threads.map(() => '?').join(', ')})`, threads.map((t) => t.id))
      : [];
    const parts: string[] = [];
    if (item.source) {
      const s = item.source;
      parts.push(`> **${s.type.replace(/_/g, ' ')}** · ${s.url ? `[${s.title}](${s.url})` : s.title}${s.by ? ` · ${s.by}` : ''}`);
    }
    parts.push((row?.body ?? '').trim());
    if (item.refs.length) {
      parts.push(`## References\n\n${item.refs.map((r) => `- **${r.typeTitle}** · ${r.url ? `[${r.title}](${r.url})` : r.title}${r.where ? ` · ${r.where}` : ''}`).join('\n')}`);
    }
    // what hangs under it: an entry that holds others is a link to its own page; a plain note is read here
    const holds = threads.filter((t) => t.drill);
    if (holds.length) {
      parts.push(`## ${holds.every((t) => t.kind === 'question') ? 'Questions' : 'Inside'}\n\n${holds.map((t) =>
        `- [${t.title}](com.kmaps.app://reader/cm/research/note/${encodeURIComponent(t.id)})${t.parts ? ` · ${t.parts}` : ''}`).join('\n')}`);
    }
    for (const t of threads.filter((x) => !x.drill)) {
      const b = threadBodies.find((x) => x.id === t.id)?.body.trim() ?? '';
      parts.push(`## ${t.title}\n\n_${t.kindTitle} · ${t.authorName} · ${t.updatedAt.slice(0, 10)}_\n\n${b}`);
    }
    const body = parts.filter(Boolean).join('\n\n');
    const facts = [item.authorName === 'Me' ? 'Mine' : `By ${item.authorName}`, item.sharedWith ? `Shared · ${item.sharedWith}` : 'Private',
      item.episodeTitle ?? item.seriesTitle, item.updatedAt.slice(0, 10)].filter((x): x is string => !!x);
    const doc: ReaderDocument = {
      docId: item.id, slug: null, title: item.title, titleAr: null, kicker: item.kindTitle,
      badge: item.groupTitle ?? item.domainTitle, facts, tags: item.tags, minutes: minutesOf(body), body, tint: item.accent,
      contents: headingContents(body),
    };
    return ok(doc);
  });

  // quick log: a source read or heard, a brainstorm on any concept, a question, or a note — filed by subject and
  // sub-domain, tied to a series and episode when it belongs to one, private or shared into one of the author's
  // workspaces; parent = a thread under another visible note (a reply to Ali's question, say)
  router.post('/cm/research', async (req, env) => {
    const user = req.headers.get('X-KM-User-Id');
    if (!user) return unauthorized('Sign in required');
    let b: Record<string, unknown>;
    try { b = (await req.json() ?? {}) as Record<string, unknown>; }
    catch { return badRequest('Request body must be valid JSON'); }
    const circles = await circlesOf(req, env);
    const v = await vocabulary(env, user, circles);

    const kind = strOf(b.kind) ?? 'note';
    if (!v.kinds.some((k) => k.key === kind)) return badRequest('unknown kind');
    const title = strOf(b.title);
    const text = typeof b.body === 'string' ? b.body.trim() : '';
    if (!title && !text) return badRequest('a title or some text is needed');

    // the parent, when there is one, must be a note the author can see; a thread takes its parent's place by default
    let parent: NoteRow | null = null;
    if (strOf(b.parent)) {
      const vis = visibleTo(user, circles, 'n.');
      parent = await queryOne<NoteRow>(env.DB_CM, `${select('head')} WHERE n.note_id = ? AND n.deleted_at IS NULL AND ${vis.sql}`, [strOf(b.parent), ...vis.params]);
      if (!parent) return badRequest('parent is not a note you can see');
    }
    const domain = strOf(b.domain) ?? parent?.domain ?? null;
    if (domain && !v.subjects.some((d) => d.key === domain)) return badRequest('unknown domain');

    // the sub-domain: one of the subject's, or a new one named on the spot
    const stmts: Array<{ sql: string; params: unknown[] }> = [];
    let group = strOf(b.group) ?? (parent ? strOf(parse(parent.meta_json).category) : null);
    const newGroup = strOf(b.group_title);
    if (newGroup) {
      if (!domain) return badRequest('a new sub-domain needs a domain');
      const key = slug(newGroup);
      if (!key) return badRequest('bad sub-domain name');
      group = key;
      if (!v.groups.some((g) => g.domain === domain && g.key === key)) {
        stmts.push({ sql: `INSERT OR IGNORE INTO cm_note_group (domain_key, group_key, title, sort_order) VALUES (?, ?, ?, 100)`, params: [domain, key, newGroup] });
      }
    } else if (group && !v.groups.some((g) => g.domain === domain && g.key === group)) return badRequest('unknown sub-domain');

    const series = strOf(b.series);
    if (series && !v.series.some((s) => s.id === series)) return badRequest('unknown series');
    const episode = strOf(b.episode);
    if (episode && !v.eps.some((e) => e.ref === episode && (!series || e.series === series))) return badRequest('unknown episode');
    const seriesRef = series ?? (episode ? v.eps.find((e) => e.ref === episode)!.series : null);

    const share = b.share === undefined ? (parent?.visibility === 'workspace' ? parent.workspace_ref : null) : strOf(b.share);
    if (share && !circles.some((c) => c.id === share)) return badRequest('not one of your workspaces');

    const refs = refsIn(b.refs);
    if (!refs) return badRequest('references need a title each, and a link that is a web or app link');

    const id = typedId('CM');
    // a book, podcast, talk or page — a new source, or one already logged
    let sourceRef = strOf(b.source_id);
    const src = b.source && typeof b.source === 'object' ? b.source as Record<string, unknown> : null;
    if (!sourceRef && src && strOf(src.title)) {
      sourceRef = typedId('CS');
      const type = strOf(src.type) ?? 'book';
      if (!SOURCE_TYPES.some((t) => t.key === type)) return badRequest('unknown source type');
      stmts.push({
        sql: `INSERT INTO cm_sources (source_id, core_user_ref, source_type, title, subtitle, language, workspace_ref, meta_json)
              VALUES (?, ?, ?, ?, ?, 'en', ?, ?)`,
        params: [sourceRef, user, type, strOf(src.title), strOf(src.by), share,
          JSON.stringify({ url: strOf(src.url), logged_from: 'research' })],
      });
    }

    const stage = domain ? (await queryOne<{ stage_key: string }>(env.DB_CM,
      `SELECT stage_key FROM cm_note_stage WHERE domain_key = ? ORDER BY sort_order LIMIT 1`, [domain]))?.stage_key ?? null : null;
    stmts.push({
      sql: `INSERT INTO cm_notes (note_id, core_user_ref, note_type, title, body_text, tags_json, meta_json, visibility, workspace_ref,
                                  domain, stage, parent_ref, created_at, updated_at)
            VALUES (?, ?, 'note', ?, ?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ','now'), strftime('%Y-%m-%dT%H:%M:%SZ','now'))`,
      params: [id, user, title, text,
        JSON.stringify(Array.isArray(b.tags) ? (b.tags as unknown[]).map(String).map((t) => t.trim()).filter(Boolean).slice(0, 8) : []),
        JSON.stringify({ kind, ...(group ? { category: group } : {}), ...(refs.length ? { refs } : {}), logged_from: 'research' }),
        share ? 'workspace' : 'private', share, domain, stage, parent ? parent.id : null],
    });
    let seq = 0;
    for (const [rel, ref] of [['series', seriesRef], ['episode', episode], ['source', sourceRef]] as const) {
      if (ref) stmts.push({ sql: `INSERT INTO cm_note_targets (target_id, note_id, target_ref, relation_type, seq_order) VALUES (?, ?, ?, ?, ?)`, params: [`${id}:${rel}`, id, ref, rel, seq++] });
    }
    await executeBatch(env.DB_CM, stmts);
    const v2 = newGroup ? await vocabulary(env, user, circles) : v;
    const [item] = await itemsFor(env, user, circles, v2, { id });
    return created(item);
  });
}
