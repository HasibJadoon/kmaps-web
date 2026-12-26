import type { Router } from '../../../shared/src/router';
import { ok } from '../../../shared/src/response';
import { query } from '../../../shared/src/db';
import type { StudioEnv } from '../env';

// A root's Root Stories episodes (owner, 2026-12-02: "any root content must be linked here — the Root Stories series"):
// the episodes of SER:bh-roots whose boundary is the root (boundary_ref ROOT:<AL root id>), each with the app link that
// opens its episode hub. Read by the quran worker's root page; titles only, no private fields.
export function rootRoutes(router: Router<StudioEnv>) {
  // every Root Stories film, by root (the Quran Roots hub's films and Shorts): the long film a root has, and how many
  // Shorts hang under it — GET /st/roots/episodes
  router.get('/st/roots/episodes', async (_req, env) => {
    const rows = await query<{ id: string; no: number | null; title_en: string | null; boundary_ref: string | null; shorts: number }>(env.DB_ST,
      `SELECT e.id, e.no, e.title_en, e.boundary_ref,
              (SELECT COUNT(*) FROM st_episode c WHERE c.parent_ref = e.id AND c.kind = 'short' AND c.status != 'archived') AS shorts
         FROM st_episode e
        WHERE e.series_ref = 'SER:bh-roots' AND e.status != 'archived' AND e.parent_ref IS NULL AND e.boundary_ref LIKE 'ROOT:%'
        ORDER BY e.no, e.id`);
    return ok({ episodes: rows.map((r) => ({ uid: String(r.boundary_ref).slice(5), id: r.id, no: r.no, title: r.title_en, shorts: r.shorts })) });
  });

  router.get('/st/roots/:uid/episodes', async (_req, env, params) => {
    const uid = decodeURIComponent(params.uid ?? '').trim();
    if (!uid) return ok({ episodes: [] });
    const rows = await query<{ id: string; no: number | null; title_en: string | null }>(env.DB_ST,
      `SELECT id, no, title_en FROM st_episode
        WHERE series_ref = 'SER:bh-roots' AND boundary_ref = ? AND status != 'archived' AND parent_ref IS NULL
        ORDER BY kind = 'long' DESC, no, id`, [`ROOT:${uid}`]);
    // each film's Shorts under it (the Quran Roots hub lists them with the film)
    const kids = rows.length ? await query<{ id: string; no: number | null; title_en: string | null; parent_ref: string }>(env.DB_ST,
      `SELECT id, no, title_en, parent_ref FROM st_episode
        WHERE parent_ref IN (${rows.map(() => '?').join(',')}) AND kind = 'short' AND status != 'archived' ORDER BY no, id`,
      rows.map((r) => r.id)) : [];
    const link = (id: string) => `com.kmaps.app://episode/${id}`;
    return ok({ episodes: rows.map((r) => ({ id: r.id, no: r.no, title: r.title_en, url: link(r.id),
      shorts: kids.filter((k) => k.parent_ref === r.id).map((k) => ({ id: k.id, no: k.no, title: k.title_en, url: link(k.id) })) })) });
  });
}
