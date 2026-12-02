import { cached } from '../../../shared/src/cache';
import type { Router } from '../../../shared/src/router';
import { ok, notFound, err } from '../../../shared/src/response';
import { softFail } from '../../../shared/src/soft-fail';
import type { QuranEnv } from '../env';

async function query<T>(db: D1Database, sql: string, binds: unknown[]): Promise<T[]> {
  const { results } = await db.prepare(sql).bind(...binds).all<T>();
  return (results ?? []) as T[];
}
const badRequest = (m: string) => err('bad_request', m, 400);

// A commentary's or an iʿrāb book's words on one āyah, in the app's ONE reader (owner, 2026-12-02: "no more generic
// readers — the reader is extended if a specific need requires it"). These replace the app's own TafsirQuoteView and
// IrabQuoteView: the worker sends a reader document — the āyah card, then the book's text as the book has it, the
// sentence holding the cited words set apart as a panel anchored {#cited}, the words themselves in bold — and the
// reader opens at that anchor. Links: com.kmaps.app://tafsir/<book>/<s>/<a>?q=… and …/irab/<book>/<s>/<a>?q=…

type Doc = { docId: string; title: string; titleAr?: string | null; kicker: string; kickerAr?: string | null; badge?: string | null;
             facts?: string[]; body: string; marks?: { ref: string; domain: string } | null };

/// Letters only, as the app's quote matcher folds them: vowel marks, tatweel, hamza seats, ة/ى and punctuation set aside.
const FOLD: Record<string, string> = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ٱ': 'ا', 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي' };
const MARK = /[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/;
export function fold(s: string): { text: string; at: number[] } {
  let text = ''; const at: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (/[ً-ٰٟـۖ-ۭ]/.test(ch)) continue;
    if (!/[\p{L}\p{N}]/u.test(ch)) continue;
    text += FOLD[ch] ?? ch; at.push(i);
  }
  return { text, at };
}

/// The text split round the sentence that holds the quote: [before, the sentence, after] (or null when not found).
export function aroundQuote(text: string, q: string | null): [string, string, string] | null {
  if (!q) return null;
  const T = fold(text), Q = fold(q).text;
  if (!Q) return null;
  const k = T.text.indexOf(Q);
  if (k < 0) return null;
  const from = T.at[k]; let to = T.at[k + Q.length - 1] + 1;
  while (to < text.length && MARK.test(text[to])) to++;   // the last letter keeps its vowel marks
  const stops = /[.۔؟!\n]/;
  let s = from; while (s > 0 && !stops.test(text[s - 1])) s--;
  let e = to; while (e < text.length && !stops.test(text[e])) e++;
  if (e < text.length) e++;
  // the cited words in bold inside their sentence
  const sentence = `${text.slice(s, from)}**${text.slice(from, to)}**${text.slice(to, e)}`;
  return [text.slice(0, s).trim(), sentence.trim(), text.slice(e).trim()];
}

const clean = (s: string | null | undefined) => (s ?? '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim();
const para = (s: string) => s.split(/\n{2,}/).map((x) => x.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);

/// The book's paragraphs with the cited sentence set apart — the reader opens at {#cited}.
export function quotedBody(paragraphs: string[], q: string | null): { md: string[]; found: boolean } {
  const md: string[] = []; let found = false;
  for (const p of paragraphs) {
    const cut = !found && !p.startsWith('#') ? aroundQuote(p, q) : null;   // a heading is never the cited text
    if (!cut) { md.push(p); continue; }
    found = true;
    if (cut[0]) md.push(cut[0]);
    md.push(`> ${cut[1]} {#cited}`);
    if (cut[2]) md.push(cut[2]);
  }
  return { md, found };
}

async function ayahCard(env: QuranEnv, s: number, a: number): Promise<string | null> {
  const [ar, en] = await Promise.all([
    query<{ t: string }>(env.DB_QR, `SELECT text_uthmani AS t FROM qr_ayah WHERE surah = ? AND ayah = ?`, [s, a]).catch(softFail([] as { t: string }[])),
    query<{ t: string }>(env.DB_QR, `SELECT t.translation_text AS t FROM qr_translation t JOIN qr_translation_source src ON src.id = t.source_id
                                      WHERE src.is_default = 1 AND t.surah = ? AND t.ayah = ? LIMIT 1`, [s, a]).catch(softFail([] as { t: string }[])),
  ]);
  if (!ar[0]?.t) return null;
  return `> ﴿${ar[0].t.trim()}﴾\n> ${clean(en[0]?.t)} [(${s}:${a})](com.kmaps.app://quran/${s}/${a})`;
}

/// These pages' shape: bump it when what they carry changes, so an older answer is never served from the cache.
const SOURCE_V = '2026-12-02b';
const shaped = (req: Request) => { const u = new URL(req.url); u.searchParams.set('v', SOURCE_V); return new Request(u.toString(), req); };

export function readerSourceRoutes(router: Router<QuranEnv>) {
  router.get('/qr/reader/tafsir/:book/:s/:a', (req, env, params) => cached(shaped(req), async () => {
    const book = decodeURIComponent(params.book ?? ''), s = parseInt(params.s ?? ''), a = parseInt(params.a ?? '');
    if (!book || isNaN(s) || isNaN(a)) return badRequest('book, sūra and āyah required');
    const q = new URL(req.url).searchParams.get('q');
    const [rows, src] = await Promise.all([
      query<{ block_type: string | null; text_ar: string | null }>(env.DB_QR,
        `SELECT block_type, text_ar FROM qr_tafsir_book_display_block
          WHERE source_slug = ? AND surah_no = ? AND ayah_no <= ? AND COALESCE(ayah_to, ayah_no) >= ? AND review_status != 'rejected'
          ORDER BY ayah_no, display_order, paragraph_index NULLS FIRST, id`, [book, s, a, a]),
      query<{ book_title_ar: string | null; author_name_ar: string | null; death_year_hijri: number | null }>(env.DB_QR,
        `SELECT book_title_ar, author_name_ar, death_year_hijri FROM qr_tafsir_book_display_source WHERE source_slug = ? LIMIT 1`, [book])
        .catch(softFail([] as { book_title_ar: string | null; author_name_ar: string | null; death_year_hijri: number | null }[])),
    ]);
    // the book's full text; its summary card only when it has no full text here
    const full = rows.filter((r) => r.block_type !== 'tafsir_card' && clean(r.text_ar));
    const use = full.length ? full : rows.filter((r) => clean(r.text_ar));
    if (!use.length) return notFound(`${book} on ${s}:${a}`);
    const head = src[0] ?? { book_title_ar: null, author_name_ar: null, death_year_hijri: null };
    const { md } = quotedBody(use.flatMap((r) => para(clean(r.text_ar))), q);
    const card = await ayahCard(env, s, a);
    const doc: Doc = {
      docId: `QR:TAFSIR:${book}:${s}:${a}`, title: clean(head.book_title_ar) || book, kicker: 'Tafsīr', kickerAr: clean(head.author_name_ar) || null,
      badge: `${s}:${a}`, facts: [clean(head.author_name_ar), head.death_year_hijri ? `ت ${head.death_year_hijri}هـ` : ''].filter(Boolean),
      body: [card, `### ${clean(head.author_name_ar) || clean(head.book_title_ar) || book}`, ...md].filter(Boolean).join('\n\n'), marks: { ref: `QRTAFSIR:${book}:${s}:${a}`, domain: 'quran' },
    };
    return ok(doc);
  }, { browser: 60, edge: 3600 }));

  router.get('/qr/reader/irab/:book/:s/:a', (req, env, params) => cached(shaped(req), async () => {
    const book = decodeURIComponent(params.book ?? ''), s = parseInt(params.s ?? ''), a = parseInt(params.a ?? '');
    if (!book || isNaN(s) || isNaN(a)) return badRequest('book, sūra and āyah required');
    const q = new URL(req.url).searchParams.get('q');
    const rows = await query<{ source_title: string | null; irab_text_ar: string | null; target_text_ar: string | null }>(env.DB_QR,
      `SELECT source_title, irab_text_ar, target_text_ar FROM qr_irab_book_entry
        WHERE source_slug = ? AND surah = ? AND ayah_from <= ? AND ayah_to >= ? ORDER BY ayah_from, entry_order, id`, [book, s, a, a]);
    const use = rows.filter((r) => clean(r.irab_text_ar));
    if (!use.length) return notFound(`${book} on ${s}:${a}`);
    // each entry its word as a small heading, then the book's parse
    const paras: string[] = [];
    for (const r of use) {
      if (clean(r.target_text_ar)) paras.push(`### ${clean(r.target_text_ar)}`);
      paras.push(...para(clean(r.irab_text_ar)));
    }
    const { md } = quotedBody(paras, q);
    const card = await ayahCard(env, s, a);
    const doc: Doc = {
      docId: `QR:IRAB:${book}:${s}:${a}`, title: clean(use[0].source_title) || book, kicker: 'Iʿrāb', kickerAr: 'الإعراب', badge: `${s}:${a}`,
      // a heading between the āyah card and the book, so the two panels never run together
      body: [card, md[0]?.startsWith('### ') ? null : `### ${clean(use[0].source_title) || book}`, ...md].filter(Boolean).join('\n\n'), marks: { ref: `QRIRAB:${book}:${s}:${a}`, domain: 'quran' },
    };
    return ok(doc);
  }, { browser: 60, edge: 3600 }));
}
