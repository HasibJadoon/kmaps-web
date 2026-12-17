// An episode's research, kept in Worldview's own database (owner 2026-12-12: "all episode research in WV, and all
// data live in the WV db"). Research (the content worker's hub) lists these pages on the episode's screen, beside its
// Question bank; the Studio episode links them; each opens in the one reader.
//
// No new tables:
//   - a page (the final preparation sheet, the talking points, the reference hub, the raw discussion to listen and
//     read, …) is a wv_notes row, note_type 'episode_page': meta.episode, meta.key, meta.seq (its order), meta.subtitle,
//     meta.icon, meta.kind (its kind's words), meta.kicker; it is its author's (core_user_ref) and shared with one
//     workspace (core_ws_ref), whose members core names — this worker never decides who they are;
//   - it is filed to the episode, and to the sources it uses, by wv_note_relations (target_type 'episode' / 'source');
//   - the videos the episode plays are wv_sources, each clip a wv_source_units row (unit_type 'clip', meta.episode), its verses
//     wv_note_relations from its pages (target_type 'quran' "2:30-38", 'bible' "Genesis 2:4-3:24"): counted here, so
//     the episode's page list says what stands behind it.
import type { Router } from '../../../shared/src/router';
import { ok, notFound, unauthorized } from '../../../shared/src/response';
import { query, queryOne } from '../../../shared/src/db';
import type { WorldviewEnv } from '../env';
import { dual } from './prefix';
import { referencesHub, clipsBySource, type RefSourceRow, type RefPageRow, type RefClipRow } from '../lib/episode-references';

interface PageRow { id: string; title: string; body_md: string | null; chars?: number; core_user_ref: string | null; core_ws_ref: string | null;
  meta_json: string | null; updated_at: string | null }

interface ReaderDocument {
  docId: string; slug: string | null; title: string; titleAr: string | null; kicker: string | null; badge: string | null;
  facts: string[] | null; tags: string[]; minutes: number; body: string; tint?: string | null;
}

export const PAGE_TYPE = 'episode_page';
const parse = (s: string | null): Record<string, unknown> => { try { const v = JSON.parse(s ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const minutesOf = (body: string) => Math.max(1, Math.round(body.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length / 200));
/** Where the one reader opens a page (kmaps-ios KMReaderURLPage). */
export const pageLink = (id: string) => `com.kmaps.app://reader/wv/research/page/${encodeURIComponent(id)}`;

/** The workspaces the caller belongs to, as core says (the caller's own sign-in asks for the caller's own only). */
async function workspacesOf(req: Request, env: WorldviewEnv): Promise<{ id: string; title: string; members: { id: string; name: string }[] }[]> {
  const auth = req.headers.get('Authorization');
  if (!env.CORE || !auth) return [];
  try {
    const res = await env.CORE.fetch(new Request('https://km-core/core/workspaces/mine/people', { headers: { Authorization: auth } }));
    if (!res.ok) return [];
    const body = (await res.json()) as { data?: unknown };
    return Array.isArray(body.data) ? body.data as never : [];
  } catch { return []; }
}

/** "The caller's own, or shared into one of their workspaces", over wv_notes. */
function visible(user: string, ws: string[]): { sql: string; params: unknown[] } {
  return ws.length
    ? { sql: `(n.core_user_ref = ? OR n.core_ws_ref IN (${ws.map(() => '?').join(', ')}))`, params: [user, ...ws] }
    : { sql: 'n.core_user_ref = ?', params: [user] };
}

/** One page as the list shows it: what it is, in one line, and where it opens. */
function card(r: PageRow, names: Map<string, string>, wsTitles: Map<string, string>, user: string) {
  const m = parse(r.meta_json);
  const body = r.body_md ?? '';
  const lede = body.split('\n').map((l) => l.trim())
    .find((l) => l && !/^(#|>|```|::|\||-|\*|\d+\.)/.test(l))?.replace(/\*\*|__|\*|`/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').slice(0, 220) ?? null;
  return {
    id: r.id, key: str(m.key), title: r.title, subtitle: str(m.subtitle), lede, icon: str(m.icon) ?? 'doc.text',
    kind: str(m.kind) ?? 'Episode page', seq: typeof m.seq === 'number' ? m.seq : 99, episode: str(m.episode),
    authorId: r.core_user_ref ?? '', authorName: r.core_user_ref === user ? 'Me' : names.get(r.core_user_ref ?? '') ?? 'Someone',
    mine: r.core_user_ref === user, sharedWith: r.core_ws_ref ? wsTitles.get(r.core_ws_ref) ?? null : null,
    // the list reads only the page's start: its length says how long it takes (about 1,200 characters a minute)
    updatedAt: r.updated_at ?? '', minutes: r.chars ? Math.max(1, Math.round(r.chars / 1200)) : minutesOf(body), link: pageLink(r.id),
    // a page that is a screen of its own (the References hub) names where it opens; others open in the reader
    opens: str(m.opens),
    // a recorded discussion says so, and whether Claude has read it (the episode's workflow, steps 3 and 4)
    ...(m.discussion && typeof m.discussion === 'object'
      ? { discussion: { analysed: !!(m.discussion as Record<string, unknown>).analysis } } : {}),
  };
}

export function episodeResearchRoutes(router: Router<WorldviewEnv>) {
  // an episode's pages, in their order, and what stands behind them (its sources, clips, verses)
  dual(router, 'get', '/research/episode/:ref', async (req, env, { ref }) => {
    const user = req.headers.get('X-KM-User-Id');
    if (!user) return unauthorized('Sign in required');
    const ws = await workspacesOf(req, env);
    const vis = visible(user, ws.map((w) => w.id));
    const rows = await query<PageRow>(env.DB_WV,
      `SELECT n.id, n.title, substr(n.body_md, 1, 1500) AS body_md, length(n.body_md) AS chars, n.core_user_ref, n.core_ws_ref, n.meta_json, n.updated_at
         FROM wv_notes n JOIN wv_note_relations r ON r.note_id = n.id AND r.target_type = 'episode' AND r.target_id = ?
        WHERE n.note_type = ? AND ${vis.sql}`, [ref, PAGE_TYPE, ...vis.params]);
    const names = new Map(ws.flatMap((w) => w.members.map((p): [string, string] => [p.id, p.name])));
    const pages = rows.map((r) => card(r, names, new Map(ws.map((w) => [w.id, w.title])), user))
      .sort((a, b) => a.seq - b.seq || a.title.localeCompare(b.title));
    const behind = await queryOne<{ sources: number; clips: number; verses: number }>(env.DB_WV,
      `SELECT (SELECT count(DISTINCT u.source_id) FROM wv_source_units u WHERE u.unit_type = 'clip' AND json_extract(u.meta_json, '$.episode') = ?1) AS sources,
              (SELECT count(*) FROM wv_source_units u WHERE u.unit_type = 'clip' AND json_extract(u.meta_json, '$.episode') = ?1) AS clips,
              (SELECT count(*) FROM wv_note_relations r JOIN wv_notes n ON n.id = r.note_id
                WHERE r.target_type IN ('quran', 'bible') AND n.note_type = '${PAGE_TYPE}' AND json_extract(n.meta_json, '$.episode') = ?1) AS verses`, [ref]);
    return ok({ episode: ref, pages, sources: behind?.sources ?? 0, clips: behind?.clips ?? 0, verses: behind?.verses ?? 0 });
  });

  // the episode's references as a hub: only what is filed to it — the sources its pages point to, the sources its clips
  // are cut from, the sources that name it — and its own pages, one section per kind (lib/episode-references)
  dual(router, 'get', '/research/episode/:ref/references', async (req, env, { ref }) => {
    const user = req.headers.get('X-KM-User-Id');
    if (!user) return unauthorized('Sign in required');
    const ws = await workspacesOf(req, env);
    const vis = visible(user, ws.map((w) => w.id));
    const pageRows = await query<PageRow>(env.DB_WV,
      `SELECT n.id, n.title, substr(n.body_md, 1, 1500) AS body_md, length(n.body_md) AS chars, n.core_user_ref, n.core_ws_ref, n.meta_json, n.updated_at
         FROM wv_notes n JOIN wv_note_relations r ON r.note_id = n.id AND r.target_type = 'episode' AND r.target_id = ?
        WHERE n.note_type = ? AND ${vis.sql}`, [ref, PAGE_TYPE, ...vis.params]);
    if (!pageRows.length) return notFound(`episode ${ref}`);
    const ids = pageRows.map((p) => p.id);
    const sources = await query<RefSourceRow>(env.DB_WV,
      `WITH filed AS (
         SELECT r.target_id AS id, max(r.relation_role) AS role FROM wv_note_relations r
          WHERE r.target_type = 'source' AND r.note_id IN (${ids.map(() => '?').join(', ')}) GROUP BY r.target_id
         UNION SELECT DISTINCT u.source_id, 'plays' FROM wv_source_units u WHERE u.unit_type = 'clip' AND json_extract(u.meta_json, '$.episode') = ?
         UNION SELECT s.id, 'names' FROM wv_sources s WHERE EXISTS (SELECT 1 FROM json_each(s.meta_json, '$.episodes') e WHERE e.value = ?))
       SELECT s.id, s.title, s.source_type, s.url, s.published_year, s.meta_json, max(f.role) AS role,
              (SELECT count(*) FROM wv_source_units u WHERE u.source_id = s.id AND u.unit_type = 'clip' AND json_extract(u.meta_json, '$.episode') = ?) AS clips,
              -- its talk, when its script is in the library with its video: the first unit of the corpus that names this source
              (SELECT (SELECT cu.id FROM wv_corpus_units cu WHERE cu.corpus_id = c.id ORDER BY cu.unit_index LIMIT 1)
                 FROM wv_scriptural_corpora c WHERE json_extract(c.meta_json, '$.wv_source_id') = s.id
                  AND json_extract(c.meta_json, '$.video.id') IS NOT NULL LIMIT 1) AS talk
         FROM filed f JOIN wv_sources s ON s.id = f.id GROUP BY s.id`, [...ids, ref, ref, ref]);
    // the clips this episode plays, each under its video so the hub plays them in place
    const clipRows = await query<RefClipRow>(env.DB_WV,
      `SELECT u.source_id, u.title, u.meta_json FROM wv_source_units u
        WHERE u.unit_type = 'clip' AND json_extract(u.meta_json, '$.episode') = ?`, [ref]);
    const clipMap = clipsBySource(clipRows);
    for (const s of sources) s.clip_list = clipMap.get(s.id) ?? [];
    const cards = pageRows.map((r) => card(r, new Map(), new Map(), user));
    const talkOf = new Map(pageRows.map((r) => [r.id, parse(r.meta_json).discussion]));
    const pages: RefPageRow[] = cards.map((c) => ({ id: c.id, title: c.title, key: c.key, subtitle: c.subtitle, icon: c.icon, kind: c.kind, seq: c.seq, minutes: c.minutes, link: c.link, discussion: talkOf.get(c.id) }));
    // the hub's own words: the page that opens it (its title, and its first line)
    const own = cards.find((c) => c.opens?.includes('/references')) ?? null;
    return ok(referencesHub(ref, sources, pages, own ? { title: own.title, lede: own.lede } : null));
  });

  // one page in the one reader
  dual(router, 'get', '/research/page/:id', async (req, env, { id }) => {
    const user = req.headers.get('X-KM-User-Id');
    if (!user) return unauthorized('Sign in required');
    const ws = await workspacesOf(req, env);
    const vis = visible(user, ws.map((w) => w.id));
    const r = await queryOne<PageRow>(env.DB_WV,
      `SELECT n.id, n.title, n.body_md, n.core_user_ref, n.core_ws_ref, n.meta_json, n.updated_at FROM wv_notes n
        WHERE n.id = ? AND n.note_type = ? AND ${vis.sql}`, [id, PAGE_TYPE, ...vis.params]);
    if (!r) return notFound(`page ${id}`);
    const m = parse(r.meta_json);
    const body = (r.body_md ?? '').trim();
    const shared = r.core_ws_ref ? ws.find((w) => w.id === r.core_ws_ref)?.title : null;
    const doc: ReaderDocument = {
      docId: r.id, slug: null, title: r.title, titleAr: null, kicker: str(m.kicker), badge: str(m.kind),
      facts: [shared ? `Shared · ${shared}` : 'Private', (r.updated_at ?? '').slice(0, 10)].filter(Boolean),
      tags: [], minutes: minutesOf(body), body,
    };
    return ok(doc);
  });
}
