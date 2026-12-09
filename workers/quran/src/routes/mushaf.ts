import type { Router } from '../../../shared/src/router';
import { ok, notFound, badRequest, internalError } from '../../../shared/src/response';
import { parseIntParam } from '../../../shared/src/validate';
import type { QuranEnv } from '../env';
import {
  QR_MUSHAF_DEFAULT_LAYOUT,
  QR_MUSHAF_MAX_PAGE,
  QR_MUSHAF_MIN_PAGE,
} from '../schemas/mushaf.schema';
import { MushafRepo } from '../repositories/mushaf.repo';
import { query } from '../../../shared/src/db';

export function mushafRoutes(router: Router<QuranEnv>) {
  router.get('/qr/mushaf/pages/:page', async (req, env, { page }) => {
    const pageNo = parseIntParam(page);
    if (!pageNo || pageNo < QR_MUSHAF_MIN_PAGE || pageNo > QR_MUSHAF_MAX_PAGE) {
      return badRequest(`page must be an integer between ${QR_MUSHAF_MIN_PAGE} and ${QR_MUSHAF_MAX_PAGE}`);
    }

    const url = new URL(req.url);
    const layout = url.searchParams.get('layout') || QR_MUSHAF_DEFAULT_LAYOUT;

    try {
      const data = await new MushafRepo(env.DB_QR).byPageNumber(pageNo, layout);
      return data ? ok(data) : notFound(`mushaf page ${pageNo}`);
    } catch (err) {
      console.error('[qr/mushaf/pages]', err);
      return internalError('Failed to load mushaf page');
    }
  });
  // The muṣḥaf's search (owner 2026-12-10: "on the muṣḥaf header, select a sūra and search a word or verse"):
  //   40:5 · 40 5      → that āyah and the page it is on
  //   Arabic           → āyāt holding a word that contains it (diacritics and alef forms ignored), or of that root
  //   anything else    → āyāt whose default English holds it
  // Each hit: {surah, ayah, page, ar, en, word_index (the matched word's position, when a word matched)}. At most 50.
  router.get('/qr/mushaf/search', async (req, env) => {
    const raw = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 80);
    if (!raw) return badRequest('q is required');
    type Hit = { surah: number; ayah: number; page: number | null; ar: string | null; en: string | null; word_index: number | null };
    const EN = `(SELECT t.translation_text FROM qr_translation t JOIN qr_translation_source ts ON ts.id = t.source_id AND ts.is_default = 1
                  WHERE t.surah = a.surah AND t.ayah = a.ayah LIMIT 1)`;
    const ref = raw.match(/^(\d{1,3})\s*[:\s.]\s*(\d{1,3})$/);
    if (ref) {
      const hits = await query<Hit>(env.DB_QR,
        `SELECT a.surah, a.ayah, a.page_number AS page, a.text_uthmani AS ar, ${EN} AS en, NULL AS word_index
           FROM qr_ayah a WHERE a.surah = ? AND a.ayah = ?`, [Number(ref[1]), Number(ref[2])]);
      return ok({ q: raw, kind: 'verse', hits });
    }
    const arabic = /[\u0600-\u06FF]/.test(raw);
    if (arabic) {
      const bare = raw.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/\s+/g, '');
      if (!bare) return ok({ q: raw, kind: 'word', hits: [] });
      const norm = `REPLACE(REPLACE(REPLACE(REPLACE(w.word_text_bare, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا'), 'ٱ', 'ا')`;
      const hits = await query<Hit>(env.DB_QR,
        `SELECT a.surah, a.ayah, a.page_number AS page, a.text_uthmani AS ar, ${EN} AS en, MIN(w.word_index) AS word_index
           FROM qr_word_occurrence w JOIN qr_ayah a ON a.surah = w.surah AND a.ayah = w.ayah
          WHERE w.root = ? OR ${norm} LIKE ?
          GROUP BY a.surah, a.ayah ORDER BY a.surah, a.ayah LIMIT 50`, [bare, `%${bare}%`]);
      return ok({ q: raw, kind: 'word', hits });
    }
    const hits = await query<Hit>(env.DB_QR,
      `SELECT a.surah, a.ayah, a.page_number AS page, a.text_uthmani AS ar, t.translation_text AS en, NULL AS word_index
         FROM qr_translation t JOIN qr_translation_source ts ON ts.id = t.source_id AND ts.is_default = 1
         JOIN qr_ayah a ON a.surah = t.surah AND a.ayah = t.ayah
        WHERE t.translation_text LIKE ? ORDER BY a.surah, a.ayah LIMIT 50`, [`%${raw}%`]);
    return ok({ q: raw, kind: 'english', hits });
  });
}
