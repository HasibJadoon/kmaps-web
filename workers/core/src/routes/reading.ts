import type { Router } from '../../../shared/src/router';
import { requireAuth } from '../../../shared/src/auth';
import { query, queryOne, execute } from '../../../shared/src/db';
import { readJsonObject } from '../../../shared/src/validate';
import { ok, badRequest, notFound } from '../../../shared/src/response';
import type { CoreEnv } from '../env';

// Active Reading's queue (owner 2026-12-10): "while I am reading I can log this … goes to Finished Reading, so I can
// focus on my weaknesses in a sūra, then a personalised drill set" — to deepen and memorise them. core_reading_mark,
// one row a mark: word · expression · grammar · root · tafsir, and 'read' (the "last reading done" bookmark, one a sūra).

const KINDS = ['word', 'expression', 'grammar', 'root', 'tafsir', 'read'] as const;
type Mark = { id: string; kind: string; surah: number; ayah: number; word_from: number; word_to: number;
              text_ar: string | null; root: string | null; lemma: string | null; state: string; created_at: string };
const COLS = 'id, kind, surah, ayah, word_from, word_to, text_ar, root, lemma, state, created_at';

const int = (v: unknown) => (typeof v === 'number' && Number.isInteger(v) ? v : Number.isInteger(Number(v)) ? Number(v) : NaN);
const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 400) : null);

export function readingRoutes(router: Router<CoreEnv>) {
  // GET /core/reading/marks?module=QR[&surah=40] — the marks, newest first, and each sūra's count by kind
  router.get('/core/reading/marks', async (req, env) => {
    const ctx = await requireAuth(req, env.JWT_SECRET);
    if (ctx instanceof Response) return ctx;
    const u = new URL(req.url);
    const module = u.searchParams.get('module') ?? 'QR';
    const surah = Number(u.searchParams.get('surah') ?? 0) || null;
    const marks = await query<Mark>(env.DB_CORE,
      `SELECT ${COLS} FROM core_reading_mark WHERE user_ref = ? AND module = ?${surah ? ' AND surah = ?' : ''}
       ORDER BY surah, ayah, word_from, kind`, surah ? [ctx.userId, module, surah] : [ctx.userId, module]);
    type Sura = { surah: number; total: number; open: number; kinds: Record<string, number>; last: string;
                  read_to: number | null; read_at: string | null };
    const by = new Map<number, Sura>();
    let bookmark: Mark | null = null;
    for (const m of marks) {
      const s = by.get(m.surah) ?? { surah: m.surah, total: 0, open: 0, kinds: {}, last: m.created_at, read_to: null, read_at: null };
      if (m.kind === 'read') {
        s.read_to = m.ayah; s.read_at = m.created_at;
        if (!bookmark || m.created_at > bookmark.created_at) bookmark = m;
      } else {
        s.total += 1;
        if (m.state === 'queued') s.open += 1;
        s.kinds[m.kind] = (s.kinds[m.kind] ?? 0) + 1;
      }
      if (m.created_at > s.last) s.last = m.created_at;
      by.set(m.surah, s);
    }
    // the queue itself (bookmarks apart), each sūra's counts and its "read to", and the newest bookmark (CONTINUE)
    const res = ok({ marks: marks.filter((m) => m.kind !== 'read'), surahs: [...by.values()].sort((a, b) => b.last.localeCompare(a.last)),
                     bookmark: bookmark ? { surah: bookmark.surah, ayah: bookmark.ayah, at: bookmark.created_at } : null });
    res.headers.set('Cache-Control', 'no-store');
    return res;
  });

  // POST /core/reading/marks {module, kind, surah, ayah, word_from, word_to, text_ar, root, lemma} — log one; again = the same row
  router.post('/core/reading/marks', async (req, env) => {
    const ctx = await requireAuth(req, env.JWT_SECRET);
    if (ctx instanceof Response) return ctx;
    const b = await readJsonObject(req);
    const module = b?.['module'] === 'AR' ? 'AR' : 'QR';
    const kind = String(b?.['kind'] ?? '');
    const surah = int(b?.['surah']), ayah = int(b?.['ayah']);
    const from = int(b?.['word_from'] ?? 0), to = int(b?.['word_to'] ?? b?.['word_from'] ?? 0);
    if (!(KINDS as readonly string[]).includes(kind)) return badRequest(`kind: ${KINDS.join(' | ')}`);
    if (!(surah >= 1 && surah <= 114) || !(ayah >= 1 && ayah <= 286)) return badRequest('surah 1–114, ayah ≥ 1');
    if (!(from >= 0 && to >= from)) return badRequest('word_from ≤ word_to');
    // the bookmark is one a sūra: setting it moves it
    if (kind === 'read') {
      await execute(env.DB_CORE, `DELETE FROM core_reading_mark WHERE user_ref = ? AND module = ? AND kind = 'read' AND surah = ?`,
                    [ctx.userId, module, surah]);
    }
    await execute(env.DB_CORE,
      `INSERT INTO core_reading_mark (user_ref, module, kind, surah, ayah, word_from, word_to, text_ar, root, lemma)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (user_ref, module, kind, surah, ayah, word_from, word_to)
       DO UPDATE SET state = 'queued', done_at = NULL, created_at = excluded.created_at, text_ar = COALESCE(excluded.text_ar, text_ar),
                     root = COALESCE(excluded.root, root), lemma = COALESCE(excluded.lemma, lemma)`,
      [ctx.userId, module, kind, surah, ayah, from, to, text(b?.['text_ar']), text(b?.['root']), text(b?.['lemma'])]);
    const mark = await queryOne<Mark>(env.DB_CORE,
      `SELECT ${COLS} FROM core_reading_mark WHERE user_ref = ? AND module = ? AND kind = ? AND surah = ? AND ayah = ?
       AND word_from = ? AND word_to = ?`, [ctx.userId, module, kind, surah, ayah, from, to]);
    return ok({ mark });
  });

  // PATCH /core/reading/marks/:id {state: 'queued' | 'done'}
  router.patch('/core/reading/marks/:id', async (req, env, { id }) => {
    const ctx = await requireAuth(req, env.JWT_SECRET);
    if (ctx instanceof Response) return ctx;
    const b = await readJsonObject(req);
    const state = b?.['state'] === 'done' ? 'done' : b?.['state'] === 'queued' ? 'queued' : null;
    if (!state) return badRequest("state: 'queued' | 'done'");
    await execute(env.DB_CORE,
      `UPDATE core_reading_mark SET state = ?, done_at = CASE WHEN ? = 'done' THEN strftime('%Y-%m-%dT%H:%M:%SZ','now') END
       WHERE id = ? AND user_ref = ?`, [state, state, id, ctx.userId]);
    const mark = await queryOne<Mark>(env.DB_CORE, `SELECT ${COLS} FROM core_reading_mark WHERE id = ? AND user_ref = ?`, [id, ctx.userId]);
    return mark ? ok({ mark }) : notFound(`mark ${id}`);
  });

  // DELETE /core/reading/marks/:id
  router.delete('/core/reading/marks/:id', async (req, env, { id }) => {
    const ctx = await requireAuth(req, env.JWT_SECRET);
    if (ctx instanceof Response) return ctx;
    await execute(env.DB_CORE, `DELETE FROM core_reading_mark WHERE id = ? AND user_ref = ?`, [id, ctx.userId]);
    return ok({ deleted: id });
  });
}
