import type { Router } from '../../../shared/src/router';
import { ok } from '../../../shared/src/response';
import { query } from '../../../shared/src/db';
import type { StudioEnv } from '../env';

// A root's Root Stories episodes (owner, 2026-12-02: "any root content must be linked here — the Root Stories series"):
// the episodes of SER:bh-roots whose boundary is the root (boundary_ref ROOT:<AL root id>), each with the app link that
// opens its episode hub. Read by the quran worker's root page; titles only, no private fields.
export function rootRoutes(router: Router<StudioEnv>) {
  router.get('/st/roots/:uid/episodes', async (_req, env, params) => {
    const uid = decodeURIComponent(params.uid ?? '').trim();
    if (!uid) return ok({ episodes: [] });
    const rows = await query<{ id: string; no: number | null; title_en: string | null }>(env.DB_ST,
      `SELECT id, no, title_en FROM st_episode
        WHERE series_ref = 'SER:bh-roots' AND boundary_ref = ? AND status != 'archived' AND parent_ref IS NULL
        ORDER BY kind = 'long' DESC, no, id`, [`ROOT:${uid}`]);
    return ok({ episodes: rows.map((r) => ({ id: r.id, no: r.no, title: r.title_en, url: `com.kmaps.app://episode/${r.id}` })) });
  });
}
