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
import { minutesOf, type ReaderDocument } from '../reader';

const HUB = 'research';
/** A source log names what was read or heard; these are the kinds of thing it can be. */
const SOURCE_KIND = 'log';
const SOURCE_TYPES = [
  { key: 'book', title: 'Book', icon: 'book.closed' }, { key: 'podcast', title: 'Podcast', icon: 'mic' },
  { key: 'talk', title: 'Talk or lecture', icon: 'person.wave.2' }, { key: 'video', title: 'Video', icon: 'play.rectangle' },
  { key: 'article', title: 'Article or page', icon: 'doc.richtext' }, { key: 'course', title: 'Course', icon: 'graduationcap' },
];

interface NoteRow {
  id: string; core_user_ref: string; title: string | null; body: string; domain: string | null;
  meta_json: string | null; tags_json: string | null; visibility: string; workspace_ref: string | null;
  parent_ref: string | null; created_at: string; updated_at: string; children: number;
}
interface TargetRow { note_id: string; target_ref: string; relation_type: string }
interface KindRow { key: string; title: string; title_ar: string | null; hint: string | null; empty_text: string | null; accent: string | null; icon: string | null }
interface DomainRow { key: string; title: string; title_ar: string | null; subtitle: string | null; accent: string; icon: string | null; status: string }
interface GroupRow { domain: string; key: string; title: string; title_ar: string | null; icon: string | null; accent: string | null }
interface SeriesRow { id: string; title: string; title_ar: string | null }
interface EpisodeRow { collection_id: string; seq_order: number; item_note: string | null; meta_json: string | null }
interface SourceRow { source_id: string; source_type: string; title: string; subtitle: string | null; meta_json: string | null }

export interface ResearchItem {
  id: string; kind: string; kindTitle: string; kindIcon: string | null; title: string; lede: string | null;
  domain: string | null; domainTitle: string | null; group: string | null; groupTitle: string | null;
  authorId: string; authorName: string; mine: boolean; sharedWith: string | null;
  series: string | null; seriesTitle: string | null; episode: string | null; episodeTitle: string | null;
  source: { id: string; type: string; title: string; by: string | null; url: string | null } | null;
  tags: string[]; children: number; accent: string | null; updatedAt: string;
}

const parse = (s: string | null): Record<string, unknown> => { try { const v = JSON.parse(s ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const strOf = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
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
  const [kinds, domains, groups, series, episodes] = await Promise.all([
    query<KindRow>(env.DB_CM, `SELECT stage_key AS key, title, title_ar, hint, empty_text, accent, icon FROM cm_note_stage WHERE domain_key = ? ORDER BY sort_order`, [HUB]),
    query<DomainRow>(env.DB_CM, `SELECT domain_key AS key, title, title_ar, subtitle, accent, icon, status FROM cm_note_domain ORDER BY sort_order`),
    query<GroupRow>(env.DB_CM, `SELECT domain_key AS domain, group_key AS key, title, title_ar, icon, accent FROM cm_note_group ORDER BY domain_key, sort_order, title`),
    query<SeriesRow>(env.DB_CM,
      `SELECT collection_id AS id, title, title_ar FROM cm_collections WHERE collection_type = 'series'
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
  return { kinds, hub, subjects, groups, series, eps };
}
type Vocab = Awaited<ReturnType<typeof vocabulary>>;

const SELECT = `SELECT n.note_id AS id, n.core_user_ref, n.title, n.body_text AS body, n.domain, n.meta_json, n.tags_json,
                       n.visibility, n.workspace_ref, n.parent_ref, n.created_at, n.updated_at,
                       (SELECT COUNT(*) FROM cm_notes c WHERE c.parent_ref = n.note_id AND c.deleted_at IS NULL) AS children
                  FROM cm_notes n`;

/** A note as a hub card, named from the vocabulary. */
function itemOf(n: NoteRow, targets: TargetRow[], sources: Map<string, SourceRow>, v: Vocab, user: string, people: Map<string, string>, circles: Circle[]): ResearchItem {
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
  return {
    id: n.id, kind: kindKey, kindTitle: kind?.title ?? 'Note', kindIcon: kind?.icon ?? null,
    title: n.title?.trim() || ledeOf(n.body) || 'Untitled', lede: n.title?.trim() ? ledeOf(n.body) : null,
    domain: n.domain, domainTitle: dom?.title ?? null, group: groupKey, groupTitle: grp?.title ?? null,
    authorId: n.core_user_ref, authorName: n.core_user_ref === user ? 'Me' : people.get(n.core_user_ref) ?? 'Someone',
    mine: n.core_user_ref === user,
    sharedWith: n.visibility === 'workspace' ? circles.find((c) => c.id === n.workspace_ref)?.title ?? null : null,
    series, seriesTitle: series ? v.series.find((s) => s.id === series)?.title ?? null : null,
    episode, episodeTitle: episode ? v.eps.find((e) => e.ref === episode)?.title ?? null : null,
    source: src ? { id: src.source_id, type: src.source_type, title: src.title, by: src.subtitle, url: strOf(sm.url) } : null,
    tags: tags.slice(0, 6), children: n.children, accent: grp?.accent ?? kind?.accent ?? dom?.accent ?? null, updatedAt: n.updated_at,
  };
}

/** The visible notes (top level, or the threads of one note) with their links and sources, as cards. */
async function itemsFor(env: ContentEnv, user: string, circles: Circle[], v: Vocab, where: { parent?: string; id?: string } = {}) {
  const vis = visibleTo(user, circles, 'n.');
  const cond = [`n.deleted_at IS NULL`, vis.sql];
  const params: unknown[] = [...vis.params];
  if (where.id) { cond.push(`n.note_id = ?`); params.push(where.id); }
  else if (where.parent) { cond.push(`n.parent_ref = ?`); params.push(where.parent); }
  else cond.push(`n.parent_ref IS NULL`);
  const notes = await query<NoteRow>(env.DB_CM, `${SELECT} WHERE ${cond.join(' AND ')} ORDER BY n.updated_at DESC LIMIT 500`, params);
  if (!notes.length) return [];
  const targets = await query<TargetRow>(env.DB_CM,
    `SELECT t.note_id, t.target_ref, t.relation_type FROM cm_note_targets t JOIN cm_notes n ON n.note_id = t.note_id
      WHERE ${cond.join(' AND ')} AND t.relation_type IN ('series', 'episode', 'source')`, params);
  const srcIds = [...new Set(targets.filter((t) => t.relation_type === 'source').map((t) => t.target_ref))];
  const sources = new Map<string, SourceRow>();
  for (let i = 0; i < srcIds.length; i += 80) {
    const chunk = srcIds.slice(i, i + 80);
    for (const s of await query<SourceRow>(env.DB_CM,
      `SELECT source_id, source_type, title, subtitle, meta_json FROM cm_sources WHERE source_id IN (${chunk.map(() => '?').join(', ')})`, chunk)) sources.set(s.source_id, s);
  }
  const people = peopleOf(user, circles);
  return notes.map((n) => itemOf(n, targets, sources, v, user, people, circles));
}

interface Section { key: string; title: string; subtitle: string | null; icon: string | null; accent: string | null; empty: string | null; items: ResearchItem[] }

/** The cards in bands, by the way the reader asked: subject, series, kind or person. */
export function sectionsOf(items: ResearchItem[], by: string, v: Vocab): Section[] {
  const out: Section[] = [];
  const push = (key: string, title: string, list: ResearchItem[], extra: Partial<Section> = {}) => {
    if (list.length || extra.empty) out.push({ key, title, subtitle: null, icon: null, accent: null, empty: null, ...extra, items: list });
  };
  if (by === 'kind') {
    for (const k of v.kinds) push(`kind:${k.key}`, k.title, items.filter((i) => i.kind === k.key), { subtitle: k.hint, icon: k.icon, accent: k.accent, empty: k.empty_text });
    push('kind:other', 'Other', items.filter((i) => !v.kinds.some((k) => k.key === i.kind)));
  } else if (by === 'series') {
    for (const s of v.series) {
      const inSeries = items.filter((i) => i.series === s.id);
      for (const e of v.eps.filter((x) => x.series === s.id)) push(`ep:${e.ref}`, `${s.title} · ${e.title}`, inSeries.filter((i) => i.episode === e.ref), { icon: 'film' });
      push(`series:${s.id}`, s.title, inSeries.filter((i) => !i.episode), { icon: 'rectangle.stack' });
    }
    push('series:none', 'Not in a series', items.filter((i) => !i.series));
  } else if (by === 'person') {
    const names = [...new Set(items.map((i) => i.authorId))].sort((a, b) => Number(items.find((i) => i.authorId === b)?.mine) - Number(items.find((i) => i.authorId === a)?.mine));
    for (const id of names) { const list = items.filter((i) => i.authorId === id); push(`person:${id}`, list[0].authorName, list, { icon: 'person.fill' }); }
  } else {
    for (const d of v.subjects) {
      const inDomain = items.filter((i) => i.domain === d.key);
      for (const g of v.groups.filter((x) => x.domain === d.key)) {
        push(`group:${d.key}:${g.key}`, `${d.title} · ${g.title}`, inDomain.filter((i) => i.group === g.key), { icon: g.icon ?? d.icon, accent: g.accent ?? d.accent, subtitle: g.title_ar });
      }
      push(`domain:${d.key}`, d.title, inDomain.filter((i) => !i.group || !v.groups.some((g) => g.domain === d.key && g.key === i.group)), { icon: d.icon, accent: d.accent, subtitle: d.title_ar });
    }
    push('domain:none', 'Unsorted', items.filter((i) => !v.subjects.some((d) => d.key === i.domain)), { icon: 'tray' });
  }
  return out;
}

const count = <T>(xs: T[], f: (x: T) => boolean) => xs.filter(f).length;

export function researchRoutes(router: Router<ContentEnv>) {

  // only the hub's own words (its cm_note_domain row), for the card that leads to it
  router.get('/cm/research/head', async (req, env) => {
    if (!req.headers.get('X-KM-User-Id')) return unauthorized('Sign in required');
    const h = await queryOne<DomainRow>(env.DB_CM, `SELECT domain_key AS key, title, title_ar, subtitle, accent, icon, status FROM cm_note_domain WHERE domain_key = ?`, [HUB]);
    return h ? ok({ title: h.title, titleAr: h.title_ar, subtitle: h.subtitle, accent: h.accent, icon: h.icon }) : notFound('research hub');
  });

  // the hub: its words, the reader's circles, the chips to filter by, and the cards in bands
  router.get('/cm/research', async (req, env) => {
    const user = req.headers.get('X-KM-User-Id');
    if (!user) return unauthorized('Sign in required');
    const url = new URL(req.url);
    const p = (k: string) => strOf(url.searchParams.get(k));
    const circles = await circlesOf(req, env);
    const v = await vocabulary(env, user, circles);
    const all = await itemsFor(env, user, circles, v);
    const q = p('q')?.toLowerCase();
    const person = p('person');
    const items = all.filter((i) =>
      (!p('domain') || i.domain === p('domain')) && (!p('group') || i.group === p('group')) && (!p('kind') || i.kind === p('kind'))
      && (!p('series') || i.series === p('series')) && (!p('episode') || i.episode === p('episode'))
      && (!person || (person === 'me' ? i.mine : person === 'shared' ? !!i.sharedWith : i.authorId === person))
      && (!q || `${i.title} ${i.lede ?? ''} ${i.tags.join(' ')} ${i.source?.title ?? ''}`.toLowerCase().includes(q)));
    const by = ['domain', 'series', 'kind', 'person'].includes(p('by') ?? '') ? p('by')! : 'domain';
    const people = peopleOf(user, circles);
    return ok({
      hub: v.hub ? { title: v.hub.title, titleAr: v.hub.title_ar, subtitle: v.hub.subtitle, accent: v.hub.accent, icon: v.hub.icon } : null,
      groupings: [
        { key: 'domain', title: 'Subject' }, { key: 'series', title: 'Series' }, { key: 'kind', title: 'Kind' }, { key: 'person', title: 'Person' },
      ],
      by,
      circles: circles.map((c) => ({ id: c.id, title: c.title, members: c.members })),
      facets: {
        domains: v.subjects.map((d) => ({ key: d.key, title: d.title, titleAr: d.title_ar, icon: d.icon, accent: d.accent, count: count(all, (i) => i.domain === d.key) })),
        groups: v.groups.filter((g) => v.subjects.some((d) => d.key === g.domain))
          .map((g) => ({ domain: g.domain, key: g.key, title: g.title, icon: g.icon, accent: g.accent, count: count(all, (i) => i.domain === g.domain && i.group === g.key) })),
        kinds: v.kinds.map((k) => ({ key: k.key, title: k.title, icon: k.icon, accent: k.accent, hint: k.hint, takesSource: k.key === SOURCE_KIND, count: count(all, (i) => i.kind === k.key) })),
        sourceTypes: SOURCE_TYPES,
        series: v.series.map((s) => ({ id: s.id, title: s.title, count: count(all, (i) => i.series === s.id),
          episodes: v.eps.filter((e) => e.series === s.id).map((e) => ({ ref: e.ref, no: e.no, title: e.title, count: count(all, (i) => i.episode === e.ref) })) })),
        people: [{ id: 'me', name: 'Me', count: count(all, (i) => i.mine) },
          ...[...people].filter(([id]) => id !== user).map(([id, name]) => ({ id, name, count: count(all, (i) => i.authorId === id) }))],
      },
      total: items.length,
      sections: sectionsOf(items, by, v),
    });
  });

  // one note as the one reader reads it: its head, its body, its source, and its threads (each with who wrote it)
  router.get('/cm/research/note/:id', async (req, env, { id }) => {
    const user = req.headers.get('X-KM-User-Id');
    if (!user) return unauthorized('Sign in required');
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
    for (const t of [...threads].reverse()) {
      const b = threadBodies.find((x) => x.id === t.id)?.body.trim() ?? '';
      parts.push(`## ${t.title}\n\n_${t.kindTitle} · ${t.authorName} · ${t.updatedAt.slice(0, 10)}_\n\n${b}`);
    }
    const body = parts.filter(Boolean).join('\n\n');
    const facts = [item.authorName === 'Me' ? 'Mine' : `By ${item.authorName}`, item.sharedWith ? `Shared · ${item.sharedWith}` : 'Private',
      item.episodeTitle ?? item.seriesTitle, item.updatedAt.slice(0, 10)].filter((x): x is string => !!x);
    const doc: ReaderDocument = {
      docId: item.id, slug: null, title: item.title, titleAr: null, kicker: item.kindTitle,
      badge: item.groupTitle ?? item.domainTitle, facts, tags: item.tags, minutes: minutesOf(body), body, tint: item.accent,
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
      parent = await queryOne<NoteRow>(env.DB_CM, `${SELECT} WHERE n.note_id = ? AND n.deleted_at IS NULL AND ${vis.sql}`, [strOf(b.parent), ...vis.params]);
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
        JSON.stringify({ kind, ...(group ? { category: group } : {}), logged_from: 'research' }),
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
