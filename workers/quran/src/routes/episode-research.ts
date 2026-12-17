// A Qurʾān episode's research (Do Zāwiya dz-qr), in the Qurʾān's own database, the same structure as Worldview's
// (workers/worldview/src/routes/episode-research.ts; owner 2026-12-18: "same structure for both"):
//   - a page is a qr_episode_page row (the topic, the research, each discussion, the master flow), its author's and
//     shared with one workspace; meta.seq orders it, meta.discussion carries a discussion's arguments and Claude's analysis;
//   - what stands behind the episode (its passages' tafsīr books, essays, videos) is named in each page's meta.sources;
//   - the hub (GET …/references) is the same as Worldview's: shared/src/episode-references.
import type { Router } from '../../../shared/src/router';
import { ok, notFound, unauthorized } from '../../../shared/src/response';
import { query, queryOne } from '../../../shared/src/db';
import type { QuranEnv } from '../env';
import { referencesHub, type RefSourceRow, type RefPageRow, type RefClip } from '../../../shared/src/episode-references';

interface PageRow { id: string; title: string; body_md: string | null; chars?: number; core_user_ref: string | null; core_ws_ref: string | null;
  meta_json: string | null; updated_at: string | null }

const parse = (s: string | null): Record<string, unknown> => { try { const v = JSON.parse(s ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const minutesOf = (body: string) => Math.max(1, Math.round(body.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length / 200));
/** Where the one reader opens a page (kmaps-ios KMReaderURLPage: reader/<module>/<path>). */
export const qrPageLink = (id: string) => `com.kmaps.app://reader/qr/research/page/${encodeURIComponent(id)}`;

async function workspacesOf(req: Request, env: QuranEnv): Promise<{ id: string; title: string; members: { id: string; name: string }[] }[]> {
  const auth = req.headers.get('Authorization');
  if (!env.CORE || !auth) return [];
  try {
    const res = await env.CORE.fetch(new Request('https://km-core/core/workspaces/mine/people', { headers: { Authorization: auth } }));
    if (!res.ok) return [];
    const body = (await res.json()) as { data?: unknown };
    return Array.isArray(body.data) ? body.data as never : [];
  } catch { return []; }
}

function visible(user: string, ws: string[]): { sql: string; params: unknown[] } {
  return ws.length
    ? { sql: `(p.core_user_ref = ? OR p.core_ws_ref IN (${ws.map(() => '?').join(', ')}))`, params: [user, ...ws] }
    : { sql: 'p.core_user_ref = ?', params: [user] };
}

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
    updatedAt: r.updated_at ?? '', minutes: r.chars ? Math.max(1, Math.round(r.chars / 1200)) : minutesOf(body), link: qrPageLink(r.id),
    opens: str(m.opens),
    ...(m.discussion && typeof m.discussion === 'object'
      ? { discussion: { analysed: !!(m.discussion as Record<string, unknown>).analysis } } : {}),
  };
}

/** The sources a page names (meta.sources), as the hub reads them; the same source named twice counts once. */
export function sourcesOf(metas: Record<string, unknown>[], episode: string): RefSourceRow[] {
  const out = new Map<string, RefSourceRow>();
  for (const m of metas) {
    for (const s of Array.isArray(m.sources) ? m.sources as Record<string, unknown>[] : []) {
      const id = str(s.id), title = str(s.title);
      if (!id || !title || out.has(id)) continue;
      const clips = (Array.isArray(s.clips) ? s.clips as Record<string, unknown>[] : []).flatMap((c): RefClip[] => {
        const start = Number(c.start), end = Number(c.end), yt = str(c.youtube);
        return yt && Number.isFinite(start) && Number.isFinite(end)
          ? [{ key: str(c.key), title: str(c.title) ?? '', use: str(c.use), youtube: yt, start, end, seconds: end - start }] : [];
      });
      out.set(id, { id, title, source_type: str(s.source_type) ?? 'book', url: str(s.url),
        published_year: typeof s.year === 'number' ? s.year : null, role: str(s.role),
        meta_json: JSON.stringify({ ...s, author: str(s.by), uses: str(s.why) ? { [episode]: str(s.why) } : undefined }), clips: clips.length, clip_list: clips });
    }
  }
  return [...out.values()];
}

export function episodeResearchRoutes(router: Router<QuranEnv>) {
  router.get('/qr/research/episode/:ref', async (req, env, { ref }) => {
    const user = req.headers.get('X-KM-User-Id');
    if (!user) return unauthorized('Sign in required');
    const ws = await workspacesOf(req, env);
    const vis = visible(user, ws.map((w) => w.id));
    const rows = await query<PageRow>(env.DB_QR,
      `SELECT p.id, p.title, substr(p.body_md, 1, 1500) AS body_md, length(p.body_md) AS chars, p.core_user_ref, p.core_ws_ref, p.meta_json, p.updated_at
         FROM qr_episode_page p WHERE p.episode_ref = ? AND ${vis.sql}`, [ref, ...vis.params]);
    const names = new Map(ws.flatMap((w) => w.members.map((p): [string, string] => [p.id, p.name])));
    const pages = rows.map((r) => card(r, names, new Map(ws.map((w) => [w.id, w.title])), user))
      .sort((a, b) => a.seq - b.seq || a.title.localeCompare(b.title));
    const src = sourcesOf(rows.map((r) => parse(r.meta_json)), ref);
    return ok({ episode: ref, pages, sources: src.length, clips: src.reduce((a, s) => a + s.clips, 0), verses: 0 });
  });

  router.get('/qr/research/episode/:ref/references', async (req, env, { ref }) => {
    const user = req.headers.get('X-KM-User-Id');
    if (!user) return unauthorized('Sign in required');
    const ws = await workspacesOf(req, env);
    const vis = visible(user, ws.map((w) => w.id));
    const rows = await query<PageRow>(env.DB_QR,
      `SELECT p.id, p.title, substr(p.body_md, 1, 1500) AS body_md, length(p.body_md) AS chars, p.core_user_ref, p.core_ws_ref, p.meta_json, p.updated_at
         FROM qr_episode_page p WHERE p.episode_ref = ? AND ${vis.sql}`, [ref, ...vis.params]);
    if (!rows.length) return notFound(`episode ${ref}`);
    const metas = rows.map((r) => parse(r.meta_json));
    const cards = rows.map((r) => card(r, new Map(), new Map(), user));
    const pages: RefPageRow[] = cards.map((c, i) => ({ id: c.id, title: c.title, key: c.key, subtitle: c.subtitle, icon: c.icon, kind: c.kind,
      seq: c.seq, minutes: c.minutes, link: c.link, discussion: metas[i].discussion }));
    const own = cards.find((c) => c.opens?.includes('/references')) ?? null;
    return ok(referencesHub(ref, sourcesOf(metas, ref), pages, own ? { title: own.title, lede: own.lede } : null));
  });

  router.get('/qr/research/page/:id', async (req, env, { id }) => {
    const user = req.headers.get('X-KM-User-Id');
    if (!user) return unauthorized('Sign in required');
    const ws = await workspacesOf(req, env);
    const vis = visible(user, ws.map((w) => w.id));
    const r = await queryOne<PageRow>(env.DB_QR,
      `SELECT p.id, p.title, p.body_md, p.core_user_ref, p.core_ws_ref, p.meta_json, p.updated_at FROM qr_episode_page p
        WHERE p.id = ? AND ${vis.sql}`, [id, ...vis.params]);
    if (!r) return notFound(`page ${id}`);
    const m = parse(r.meta_json);
    const body = (r.body_md ?? '').trim();
    const shared = r.core_ws_ref ? ws.find((w) => w.id === r.core_ws_ref)?.title : null;
    return ok({ docId: r.id, slug: null, title: r.title, titleAr: null, kicker: str(m.kicker), badge: str(m.kind),
      facts: [shared ? `Shared · ${shared}` : 'Private', (r.updated_at ?? '').slice(0, 10)].filter(Boolean),
      tags: [], minutes: minutesOf(body), body });
  });
}
