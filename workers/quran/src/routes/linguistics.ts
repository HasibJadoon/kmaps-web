import type { Router } from '../../../shared/src/router';
import { ok, notFound, badRequest } from '../../../shared/src/response';
import { query, queryOne } from '../../../shared/src/db';
import { parseIntParam } from '../../../shared/src/validate';
import type { QuranEnv } from '../env';
import { labels, byKey, card } from '../lib/labels';

// A sūra's Linguistics screen.
//
//   GET /qr/linguistics/:s              the cards (qr_study_label scope linguistics_card), each with
//                                       what it opens and whether the sūra has anything for it
//   GET /qr/linguistics/:s/expressions  the sūra's expressions (qr_drill_anchor family 'expression'),
//                                       one per phrase and āyah, with every source that records it
//
// A card's extra.open says what it opens: near_synonyms · morphology · expressions · layer (a sūra
// layer page, extra.layer) · none (not built yet). The app draws the cards; it holds none of them.

export function linguisticsRoutes(router: Router<QuranEnv>) {
  router.get('/qr/linguistics/:surahId', async (_req, env, { surahId }) => {
    const s = parseIntParam(surahId);
    if (!s || s < 1 || s > 114) return badRequest('Invalid surahId');
    const [L, head, layers, ex] = await Promise.all([
      labels(env),
      queryOne<{ id: number }>(env.DB_QR, `SELECT id FROM qr_surah WHERE id = ?`, [s]),
      query<{ layer: string }>(env.DB_QR, `SELECT layer FROM qr_surah_layer WHERE surah = ?`, [s]),
      queryOne<{ n: number }>(env.DB_QR,
        `SELECT COUNT(DISTINCT ayah || '|' || head_ar) AS n FROM qr_drill_anchor WHERE family = 'expression' AND surah = ?`, [s]),
    ]);
    if (!head) return notFound(`surah ${s}`);
    const built = new Set(layers.map((r) => r.layer));
    const cards = (L.linguistics_card ?? []).map((l) => {
      const open = String(l.extra?.open ?? 'none');
      const layer = typeof l.extra?.layer === 'string' ? l.extra.layer : null;
      const count = open === 'expressions' ? (ex?.n ?? 0) : null;
      const ready = open === 'layer' ? !!layer && built.has(layer)
        : open === 'expressions' ? (count ?? 0) > 0
        : open !== 'none';
      return { ...card(l), open, layer, count, ready };
    });
    return ok({ surah: s, cards });
  });

  router.get('/qr/linguistics/:surahId/expressions', async (_req, env, { surahId }) => {
    const s = parseIntParam(surahId);
    if (!s || s < 1 || s > 114) return badRequest('Invalid surahId');
    const [L, rows] = await Promise.all([
      labels(env),
      query<{ ayah: number; word_index: number; head_ar: string; label_en: string | null; lemma: string | null;
              root: string | null; source: string; note: string | null }>(env.DB_QR,
        `SELECT ayah, word_index, head_ar, label_en, lemma, COALESCE(root, al_root) AS root, source, note
           FROM qr_drill_anchor WHERE family = 'expression' AND surah = ? ORDER BY ayah, word_index`, [s]),
    ]);
    const names = byKey(L.source_name);
    const items: { ayah: number; ar: string; en: string | null; root: string | null; note: string | null; sources: string[] }[] = [];
    const at = new Map<string, number>();
    for (const r of rows) {
      const key = `${r.ayah}|${r.head_ar}`;
      const name = names.get(r.source)?.label ?? r.source;
      const i = at.get(key);
      if (i == null) {
        at.set(key, items.length);
        items.push({ ayah: r.ayah, ar: r.head_ar, en: r.label_en, root: r.root, note: r.note, sources: [name] });
      } else {
        const it = items[i];
        if (!it.sources.includes(name)) it.sources.push(name);
        it.en ??= r.label_en; it.note ??= r.note; it.root ??= r.root;
      }
    }
    const lab = byKey(L.linguistics_card).get('expression');
    return ok({ surah: s, card: lab ? card(lab) : null, items });
  });
}
