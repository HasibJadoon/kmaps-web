import type { Router } from '../../../shared/src/router';
import { ok, created, badRequest, notFound } from '../../../shared/src/response';
import { cached } from '../../../shared/src/cache';
import { query } from '../../../shared/src/db';
import type { WorldviewEnv } from '../env';
import { PositionRepo } from '../repositories/position.repo';

const CORPUS_TTL = { browser: 14400, edge: 86400 };

function parseScope(surah: string, range: string) {
  const s = Number(surah);
  const m = /^(\d+)(?:-(\d+))?$/.exec(range);
  if (!s || !m) return null;
  const from = Number(m[1]);
  return { s, from, to: m[2] ? Number(m[2]) : from };
}

export function positionRoutes(router: Router<WorldviewEnv>) {

  router.get('/wv/positions/passage/:surah/:range', (req, env, { surah, range }) =>
    cached(req, async () => {
      const sc = parseScope(surah, range);
      if (!sc) return badRequest('Expected /passage/{surah}/{from}[-{to}]');
      const repo = new PositionRepo(env.DB_WV);
      const [positions, concepts] = await Promise.all([
        repo.forPassage(sc.s, sc.from, sc.to),

        repo.conceptsForPassage(sc.s, sc.from, sc.to),
      ]);
      return ok({ surah: sc.s, ayahFrom: sc.from, ayahTo: sc.to, concepts, positions });
    }, CORPUS_TTL),
  );

  router.get('/wv/positions/concept/:ref', (req, env, { ref }) =>
    cached(req, async () => {
      if (!ref?.startsWith('CN:')) return badRequest('Expected a CN: concept id');
      const rows = await new PositionRepo(env.DB_WV).forConcept(ref);
      return ok({ concept: ref, worldviews: rows.length, positions: rows });
    }, CORPUS_TTL),
  );

  router.post('/wv/positions', async (req, env) => {
    const b = await req.json() as Record<string, unknown>;
    const conceptRef  = String(b.concept_ref ?? '');
    const traditionId = String(b.tradition_id ?? '');
    const text        = String(b.position_text ?? '').trim();
    if (!conceptRef.startsWith('CN:')) return badRequest('concept_ref must be a CN: id');
    if (!traditionId) return badRequest('tradition_id required');
    if (!text)        return badRequest('position_text required');

    const row = await new PositionRepo(env.DB_WV).create({
      conceptRef, traditionId, text,
      title: String(b.position_title ?? '').trim() || text.slice(0, 80),
      positionType: b.position_type ? String(b.position_type) : undefined,
      surah:    b.surah     != null ? Number(b.surah)     : null,
      ayahFrom: b.ayah_from != null ? Number(b.ayah_from) : null,
      ayahTo:   b.ayah_to   != null ? Number(b.ayah_to)   : null,
    });
    return row ? created(row) : notFound('position after insert');
  });

  // The passages that have a contrast built (a Qurʾānic claim with a rebuttal), for the
  // Lens screen's passage list. Read from the claim node ids: wv_node_qs{surah}_{from}_{to}_….
  router.get('/wv/positions/contrast', (req, env) =>
    cached(req, async () => {
      const rows = await query<{ id: string }>(
        env.DB_WV,
        `SELECT DISTINCT e.to_node_id AS id
           FROM wv_node_edges e
          WHERE e.relation_type = 'rebuts' AND e.to_node_id LIKE 'wv_node_qs%'`,
        [],
      );
      const seen = new Map<string, { surah: number; from: number; to: number }>();
      for (const r of rows) {
        const m = /^wv_node_qs(\d+)_(\d+)_(\d+)_/.exec(r.id);
        if (!m) continue;
        const p = { surah: Number(m[1]), from: Number(m[2]), to: Number(m[3]) };
        seen.set(`${p.surah}:${p.from}-${p.to}`, p);
      }
      const list = [...seen.values()].sort((a, b) => a.surah - b.surah || a.from - b.from);
      const names = await surahNames(env, [...new Set(list.map((p) => p.surah))]);
      return ok({
        passages: list.map((p) => {
          const ref = `${p.surah}:${p.from}${p.to !== p.from ? `–${p.to}` : ''}`;
          const name = names.get(p.surah);
          return { ...p, scope_ref: `${p.surah}:${p.from}-${p.to}`, label: name ? `${name} ${ref}` : ref };
        }),
      });
    }, CORPUS_TTL),
  );

  router.get('/wv/positions/contrast/:surah/:range', async (_req, env, { surah, range }) => {
    const [fromStr, toStr] = String(range).split('-');
    const ayahFrom = Number(fromStr);
    const ayahTo   = Number(toStr ?? fromStr);
    if (!Number.isFinite(ayahFrom)) return badRequest('range must look like 2-6');

    const rows = await query<{
      claim_id: string; claim: string; claim_summary: string | null;
      counter_id: string; counter: string; counter_summary: string | null;
    }>(
      env.DB_WV,
      `SELECT l.id AS claim_id,   l.title AS claim,   l.summary AS claim_summary,
              k.id AS counter_id, k.title AS counter, k.summary AS counter_summary
         FROM wv_node_edges e
         JOIN wv_nodes k ON k.id = e.from_node_id
         JOIN wv_nodes l ON l.id = e.to_node_id
        WHERE e.relation_type = 'rebuts'
          AND l.id LIKE ?
        ORDER BY l.id`,
      [`wv_node_qs${surah}_${ayahFrom}_${ayahTo}_%`],
    );

    return ok({
      surah: Number(surah), ayahFrom, ayahTo,
      scopeRef: `${surah}:${ayahFrom}-${ayahTo}`,
      // a summary that only repeats its title says nothing: it is sent empty, so the reader sees each line once
      pairs: rows.map((r) => ({
        ...r,
        claim_summary: r.claim_summary?.trim() === r.claim.trim() ? null : r.claim_summary,
        counter_summary: r.counter_summary?.trim() === r.counter.trim() ? null : r.counter_summary,
      })),

      sides: { claim: 'Qurʾānic reading', counter: 'Secular reading' },
    });
  });

}

/** Sūra transliterations from the QR worker (service binding); empty when unreachable. */
async function surahNames(env: WorldviewEnv, ids: number[]): Promise<Map<number, string>> {
  const out = new Map<number, string>();
  if (!env.QURAN || !ids.length) return out;
  await Promise.all(ids.map(async (id) => {
    try {
      const res = await env.QURAN!.fetch(`https://km-quran-worker/qr/surahs/${id}`);
      if (!res.ok) return;
      const body = await res.json() as { data?: { name_transliteration?: string | null; name_en?: string | null } };
      const name = body.data?.name_transliteration ?? body.data?.name_en ?? null;
      if (name) out.set(id, name);
    } catch {
      // the list still renders with bare references
    }
  }));
  return out;
}
