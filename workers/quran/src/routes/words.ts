import type { Router } from '../../../shared/src/router';
import { ok, badRequest } from '../../../shared/src/response';
import { parseIntParam } from '../../../shared/src/validate';
import type { QuranEnv } from '../env';
import { WordRepo } from '../repositories/word.repo';

export function wordRoutes(router: Router<QuranEnv>) {

  router.get('/qr/words', async (req, env) => {
    const url = new URL(req.url);
    const surah = parseIntParam(url.searchParams.get('surah') ?? '');
    const ayah  = parseIntParam(url.searchParams.get('ayah')  ?? '');
    if (!surah) return badRequest('surah param is required');

    const repo = new WordRepo(env.DB_QR);

    if (ayah) return ok(await repo.byAyah(surah, ayah));

    const from = parseIntParam(url.searchParams.get('from') ?? '');
    const to   = parseIntParam(url.searchParams.get('to')   ?? '');
    if (from && to) return ok(await repo.byRange(surah, from, to));

    return badRequest('Provide ayah or from+to range');
  });

  /// The roots that occur in the whole Qurʾān, one sūra, or one range of it — each with how often and where it is first
  /// met. The order is the reading order from Sūra 40 (40 → 114, then 1 → 39), the order the roots series films in
  /// (owner, 2026-12-01: the roots grid is global; a sūra or passage is only a view of it).
  ///   GET /qr/roots/in                       every Qurʾānic root
  ///   GET /qr/roots/in?surah=40              the roots of Ghāfir
  ///   GET /qr/roots/in?surah=40&from=1&to=5  the roots of 40:1–5
  router.get('/qr/roots/in', async (req, env) => {
    const url = new URL(req.url);
    const surah = parseIntParam(url.searchParams.get('surah') ?? '');
    const from  = parseIntParam(url.searchParams.get('from') ?? '');
    const to    = parseIntParam(url.searchParams.get('to') ?? '');
    const where: string[] = ["root IS NOT NULL", "root <> ''"]; const binds: number[] = [];
    if (surah) { where.push('surah = ?'); binds.push(surah); }
    if (surah && from && to) { where.push('ayah BETWEEN ? AND ?'); binds.push(from, to); }
    // each root also carries its unique lemmas (owner 2026-12-01: "each root unique lemmas … each root must cover all
    // lemmas"): `lemmas` across the whole Qurʾān (what its film must cover), `lemmas_here` within the scope asked for
    const { results } = await env.DB_QR.prepare(
      `WITH L AS (SELECT root, COUNT(DISTINCT lemma) AS lm FROM qr_word_occurrence
                   WHERE root IS NOT NULL AND root <> '' AND lemma IS NOT NULL GROUP BY root)
       SELECT o.root, COUNT(*) AS n, COUNT(DISTINCT o.lemma) AS here, L.lm AS lemmas,
              MIN(((o.surah + 74) % 114) * 1000000 + o.ayah * 1000 + o.word_index) AS k
         FROM qr_word_occurrence o LEFT JOIN L ON L.root = o.root
        WHERE ${where.map((w) => w.replace(/\b(root|surah|ayah)\b/g, 'o.$1')).join(' AND ')}
        GROUP BY o.root ORDER BY k`).bind(...binds).all<{ root: string; n: number; here: number; lemmas: number | null; k: number }>();
    const first = (k: number) => { const s = Math.floor(k / 1000000), a = Math.floor((k % 1000000) / 1000); return `${((s + 40 - 1) % 114) + 1}:${a}`; };
    return ok({ surah: surah ?? null, from: from ?? null, to: to ?? null,
                roots: results.map((r) => ({ root: r.root, n: r.n, lemmas: r.lemmas ?? 0, lemmas_here: r.here, first: first(r.k) })) });
  });

  router.get('/qr/words/by-root', async (req, env) => {
    const url  = new URL(req.url);
    const root = url.searchParams.get('root');
    if (!root) return badRequest('root param required');

    return ok(await new WordRepo(env.DB_QR).byRoot(root));
  });
}
