/// Read along — the series km_content holds, and one episode's scenes (src/readalong.ts).
///   GET /cm/readalong?surah=40&place=intro|surah   the series offered on that page
///   GET /cm/readalong/:id?ep=1                      one episode: chrome, episodes, scenes (:id = a series, or an episode's doc)
///   GET /cm/readalong/:id/room/:ep                  (WebSocket) the live room of an episode, one or many join (readalong-room.ts)
///   GET /cm/readalong/:id/room/:ep/takes            that room's takes: per scene, its start and end from the mark
import type { Router } from '../../../shared/src/router';
import { actorRef } from '../../../shared/src/auth';
import { query, queryOne } from '../../../shared/src/db';
import { badRequest, notFound, ok, unauthorized } from '../../../shared/src/response';
import type { ContentEnv } from '../env';
import { offeredHere, readalongConfig, shapeEpisode, type BlockRow, type EpisodeRow, type SeriesRow } from '../readalong';

export function readAlongRoutes(router: Router<ContentEnv>) {
  router.get('/cm/readalong', async (req, env) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const sp = new URL(req.url).searchParams;
    const surah = Number(sp.get('surah') ?? 0), place = sp.get('place') ?? 'surah';
    const rows = await query<SeriesRow>(env.DB_CM,
      `SELECT collection_id, title, title_ar, meta_json FROM cm_collections
        WHERE collection_type = 'series' AND json_extract(meta_json, '$.readalong') IS NOT NULL`);
    const out = rows.map((r) => ({ r, cfg: readalongConfig(r.meta_json) }))
      .filter((x): x is { r: SeriesRow; cfg: NonNullable<typeof x.cfg> } => !!x.cfg && offeredHere(x.cfg, place, surah))
      .sort((a, b) => (a.cfg.stream ?? 99) - (b.cfg.stream ?? 99))
      .map(({ r, cfg }) => ({ id: r.collection_id, title: r.title, stream: cfg.stream ?? null, name_en: r.title, name_ar: r.title_ar,
                              line: cfg.labels['hub_line'] ?? '', surah: cfg.surah ?? null }));
    return ok(out);
  });

  // One episode's deck, opened by its series (+ ?ep=) or by its own doc id (an episode's scenes_ref in km_studio, any
  // domain). A doc in a read-along series takes that series' look and episodes; a doc in none takes its domain's
  // default (cm_collections collection_type 'readalong_default', meta.domain) and stands alone as episode 1.
  type Found = { series: SeriesRow; cfg: NonNullable<ReturnType<typeof readalongConfig>>; episodes: EpisodeRow[]; ep: EpisodeRow };
  const EP_SQL = `SELECT d.doc_id, d.title, d.meta_json, COALESCE(json_extract(i.meta_json, '$.episode_no'), i.seq_order) AS episode_no
         FROM cm_collection_items i JOIN cm_documents d ON d.doc_id = i.target_ref
        WHERE i.collection_id = ? ORDER BY episode_no`;
  const find = async (env: ContentEnv, id: string, want: number): Promise<Found | null> => {
    if (id.startsWith('CM:DOC:')) {
      const doc = await queryOne<{ doc_id: string; title: string; meta_json: string | null; domain: string | null }>(env.DB_CM,
        `SELECT doc_id, title, meta_json, domain FROM cm_documents WHERE doc_id = ?`, [id]);
      if (!doc) return null;
      const inSeries = await queryOne<SeriesRow>(env.DB_CM,
        `SELECT c.collection_id, c.title, c.title_ar, c.meta_json FROM cm_collection_items i JOIN cm_collections c ON c.collection_id = i.collection_id
          WHERE i.target_ref = ? AND c.collection_type = 'series' AND json_extract(c.meta_json, '$.readalong') IS NOT NULL LIMIT 1`, [id]);
      if (inSeries) {
        const cfg = readalongConfig(inSeries.meta_json);
        const episodes = await query<EpisodeRow>(env.DB_CM, EP_SQL, [inSeries.collection_id]);
        const ep = episodes.find((e) => e.doc_id === id);
        if (cfg && ep) return { series: inSeries, cfg, episodes, ep };
      }
      const def = await queryOne<SeriesRow>(env.DB_CM,
        `SELECT collection_id, title, title_ar, meta_json FROM cm_collections WHERE collection_type = 'readalong_default'
          ORDER BY json_extract(meta_json, '$.domain') = ? DESC LIMIT 1`, [doc.domain ?? 'quran']);
      const cfg = def ? readalongConfig(def.meta_json) : null;
      if (!def || !cfg) return null;
      const ep: EpisodeRow = { doc_id: doc.doc_id, title: doc.title, meta_json: doc.meta_json, episode_no: 1 };
      return { series: { collection_id: doc.doc_id, title: doc.title, title_ar: def.title_ar, meta_json: def.meta_json }, cfg, episodes: [ep], ep };
    }
    const series = await queryOne<SeriesRow>(env.DB_CM,
      `SELECT collection_id, title, title_ar, meta_json FROM cm_collections WHERE collection_id = ? AND collection_type = 'series'`, [id]);
    const cfg = series ? readalongConfig(series.meta_json) : null;
    if (!series || !cfg) return null;
    const episodes = await query<EpisodeRow>(env.DB_CM, EP_SQL, [id]);
    if (!episodes.length) return null;
    return { series, cfg, episodes, ep: episodes.find((e) => e.episode_no === want) ?? episodes[0] };
  };

  router.get('/cm/readalong/:id', async (req, env, { id }) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const f = await find(env, id, Number(new URL(req.url).searchParams.get('ep') ?? 0));
    if (!f) return notFound(`read-along ${id}`);
    const blocks = await query<BlockRow>(env.DB_CM,
      `SELECT block_id, seq_order, attrs_json FROM cm_blocks WHERE doc_id = ? AND block_type = 'scene' ORDER BY seq_order`, [f.ep.doc_id]);
    return ok(shapeEpisode(f.series, f.cfg, f.episodes, f.ep, blocks));
  });

  // The live room of one episode (a Durable Object per episode doc): one iPad or many join it, and every tap is
  // shared, so all show the same scene and point.
  const room = async (req: Request, env: ContentEnv, id: string, epNo: string, takes: boolean) => {
    const user = actorRef(req);
    if (!user) return unauthorized('Authenticated user required');
    if (!takes && req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return badRequest('WebSocket upgrade required');
    const f = await find(env, id, Number(epNo));
    if (!f || f.ep.episode_no !== Number(epNo) || !env.READALONG_ROOM) return notFound(`no live room for ${id} episode ${epNo}`);
    const headers = new Headers(req.headers);
    headers.set('X-KM-Episode-Id', f.ep.doc_id);
    return env.READALONG_ROOM.get(env.READALONG_ROOM.idFromName(f.ep.doc_id)).fetch(new Request(req.url, { headers }));
  };
  router.get('/cm/readalong/:id/room/:ep', (req, env, { id, ep }) => room(req, env, id, ep, false));
  router.get('/cm/readalong/:id/room/:ep/takes', (req, env, { id, ep }) => room(req, env, id, ep, true));
}
