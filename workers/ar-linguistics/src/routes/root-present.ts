import { laneSections, laneRoman, type LaneBlock } from '../lib/lane-senses';
import type { Router } from '../../../shared/src/router';
import { ok, badRequest } from '../../../shared/src/response';
import { query } from '../../../shared/src/db';
import { cached } from '../../../shared/src/cache';
import { softFail } from '../../../shared/src/soft-fail';
import type { ArLinguisticsEnv } from '../env';
import { ASL_BOOK, SOURCES } from './arcs';

// A root's layers, ready to PRESENT (owner, 2026-12-02: "all from data directly … fully dynamic … best for the long
// term"): every layer the registry marks for the root page (ar_ling_reg_sub_layer.present_*, migration 0229), in its
// part and order, each with its rows read from its own table and shaped to one small contract — {ar, en, label, note,
// count, ref, source} — so the page draws any layer by its registry shape. A layer with no rows for the root is left out.
// A new layer appears on every root page by its registry row plus one reader below.

type Row = { ar?: string | null; en?: string | null; label?: string | null; note?: string | null; count?: number | null;
             ref?: string | null; source?: { slug: string; book: string; root: string; page?: string | null } | null; extra?: Record<string, unknown> };
type Reg = { sub_code: string; present_part: string; present_shape: string; present_title_en: string | null; present_title_ar: string | null;
             present_icon: string | null; present_order: number | null;
             present_max: number | null; present_item_icon: string | null };
type Env = ArLinguisticsEnv;
const book = (slug: string | null) => (slug ? ASL_BOOK[slug] ?? SOURCES[slug]?.short?.replace(/^the /, '') ?? slug : '');
/// a book's name in Arabic script for anything shown (no transliteration on the page)
const bookAr = (slug: string | null) => (slug ? SOURCES[slug]?.ar ?? book(slug) : '');

/// A book by its name, never its slug: the registry's name, else the slug's words ('sinai_key_terms' → 'Sinai Key Terms').
const bookName = (slug: string) => (ASL_BOOK[slug] ?? SOURCES[slug]?.short?.replace(/^the /, '') ?? slug.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' '));
/// Whole sentences up to n characters (never cut mid-word or mid-sentence when a sentence fits).
export function sentences(x: string, n: number): string {
  const t = x.replace(/\s+/g, ' ').trim(); if (t.length <= n) return t;
  const cut = t.slice(0, n); const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '));
  return end > 60 ? cut.slice(0, end + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

/// A book's own examples of the root, beside the line that states its first meaning (owner, 2026-12-02: "evidence —
/// examples, max 3, simple, from the sources"): short sentences of the same entry that use the root, never verse lines
/// (they carry *), never the stated line again — at most two, so with the stated line the evidence is three.
export function examplesOf(text: string | null, statement: string, root: string): string[] {
  if (!text) return [];
  const fold = (x: string) => x.replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/\s+/g, ' ').trim();
  const st = fold(statement);
  const re = new RegExp([...root].join('[\\u0600-\\u06FF]{0,2}'));
  const out: string[] = [];
  for (const raw of text.split(/(?<=[.؟!؛])\s+|\n+/)) {
    const s0 = raw.trim().replace(/[.:،؛]+$/, '').trim(); const f = fold(s0);
    if (s0.length < 8 || s0.length > 110 || s0.includes('*') || !/[\u0600-\u06FF]{3}/.test(s0) || /[A-Za-z]{3}/.test(s0)) continue;
    if (!re.test(f) || st.includes(f) || f.includes(st) || out.some((o) => fold(o) === f)) continue;
    out.push(s0); if (out.length === 2) break;
  }
  return out;
}

/// One reader per layer: the root's rows of that layer, in the shared shape.
const READERS: Record<string, (env: Env, root: string, uid: string) => Promise<Row[]>> = {
  '10-DNA': async (env, root) => (await query<{ headline_en: string | null; headline_ar: string | null; core_en: string | null; core_ar: string | null }>(env.DB_AL,
    `SELECT headline_en, headline_ar, core_en, core_ar FROM ar_ling_root_dna WHERE root_norm = ?`, [root]).catch(softFail([])))
    .map((r) => ({ en: r.headline_en ?? r.core_en, ar: r.headline_ar ?? r.core_ar, note: r.core_en })),
  '12-ASL': async (env, root) => (await query<{ source_slug: string | null; statement_ar: string; statement_en: string | null; page_ref: string | null;
      death_hijri: number | null; is_primary: number; authority_ar: string | null; text_plain: string | null; reading_en: string | null; reading_ar: string | null; book_ar: string | null }>(env.DB_AL,
    `SELECT a.source_slug, a.statement_ar, a.statement_en, a.page_ref, a.death_hijri, a.is_primary, a.authority_ar, b.text_plain, a.reading_en, a.reading_ar,
            COALESCE(src.title_short_ar, src.title_ar) AS book_ar
       FROM ar_ling_root_asl a LEFT JOIN ar_ling_lexicon_block b ON b.id = a.block_id LEFT JOIN ar_ling_source src ON src.slug = a.source_slug
      WHERE a.root_norm = ? AND a.status = 'active' ORDER BY a.is_primary DESC, COALESCE(a.death_hijri, 9999), a.source_slug`, [root]).catch(softFail([])))
    .map((r) => ({ ar: r.statement_ar, en: r.statement_en, label: (r.source_slug && SOURCES[r.source_slug]?.ar) || book(r.source_slug), count: r.death_hijri, note: r.is_primary ? 'primary' : null, who: r.authority_ar, examples: examplesOf(r.text_plain, r.statement_ar, root), reading: r.reading_en, readingAr: r.reading_ar,
                   source: r.source_slug ? { slug: r.source_slug, book: r.book_ar ?? bookAr(r.source_slug), root, page: r.page_ref } : null })),
  '16-TAT': async (env, root) => (await query<{ stage_no: number; stage_ar: string; stage_en: string | null; note_en: string | null }>(env.DB_AL,
    `SELECT stage_no, stage_ar, stage_en, note_en FROM ar_ling_root_tatawwur WHERE root_norm = ? AND status <> 'rejected' ORDER BY stage_no`, [root]).catch(softFail([])))
    .map((r) => ({ ar: r.stage_ar, en: r.stage_en, label: String(r.stage_no), note: r.note_en })),
  '17-ARC': async (env, root) => {
    const arcs = await query<{ id: string; arc_en: string | null; arc_ar: string | null }>(env.DB_AL,
      `SELECT id, arc_en, arc_ar FROM ar_ling_sense_arc WHERE root_norm = ? AND scope_level = 'root' AND status <> 'rejected' ORDER BY is_primary DESC, id`, [root]).catch(softFail([]));
    if (!arcs.length) return [];
    const steps = await query<{ arc_id: string; step_no: number; label_en: string | null; label_ar: string | null }>(env.DB_AL,
      `SELECT s.arc_id, s.step_no, r.label_en, r.label_ar FROM ar_ling_sense_arc_step s JOIN ar_ling_root_sense r ON r.id = s.sense_id
        WHERE s.arc_id IN (${arcs.map(() => '?').join(',')}) ORDER BY s.arc_id, s.step_no`, arcs.map((a) => a.id)).catch(softFail([]));
    return arcs.map((a) => ({ en: a.arc_en, ar: a.arc_ar, extra: { steps: steps.filter((s) => s.arc_id === a.id).map((s) => ({ en: s.label_en, ar: s.label_ar })) } }));
  },
  '15-AXIS': async (env, root) => (await query<{ axis_en: string; axis_ar: string | null; weight: number | null; note_en: string | null; basis_json: string | null }>(env.DB_AL,
    `SELECT axis_en, axis_ar, weight, note_en, basis_json FROM ar_ling_root_sense_axis WHERE root_norm = ? AND status = 'live' ORDER BY weight DESC, axis_key`, [root]).catch(softFail([])))
    .map((r) => ({ en: r.axis_en, ar: r.axis_ar, count: r.weight, note: r.note_en,
                   // the books it stands on, by name (their slugs in basis_json)
                   books: (() => { try { return (JSON.parse(r.basis_json ?? '[]') as string[]).map((x) => bookAr(x)).filter(Boolean); } catch { return []; } })() })),
  '32-FIELD': async (env, root) => (await query<{ field_name_en: string | null; field_name_ar: string | null; note_md: string | null; is_primary: number; weight: number | null }>(env.DB_AL,
    `SELECT f.field_name_en, f.field_name_ar, h.note_md, h.is_primary, h.weight FROM ar_ling_root_haql h LEFT JOIN ar_ling_reg_semantic_field f ON f.id = h.field_id
      WHERE h.root_norm = ? AND h.status = 'live' ORDER BY h.is_primary DESC, h.weight DESC`, [root]).catch(softFail([])))
    .map((r) => ({ en: r.field_name_en, ar: r.field_name_ar, note: r.note_md, label: r.is_primary ? 'primary' : null })),
  '200-LEM': async (env, _root, uid) => (await query<{ lemma_id: string; lemma_text: string; wazn_ar: string | null; class_ar: string | null; class_en: string | null;
      base_verb: string | null; transitivity: string | null; jumud: string | null; quote_ar: string | null; source_slug: string | null; is_quran_word: number }>(env.DB_AL,
    `SELECT w.lemma_id, l.lemma_text, s.wazn_ar, g.name_ar AS class_ar, g.name_en AS class_en, w.base_verb,
            COALESCE(tr.name_en, w.transitivity) AS transitivity, j.name_en AS jumud, w.quote_ar, w.source_slug, l.is_quran_word
       FROM ar_ling_root_lemma_wazn w JOIN ar_ling_root_lemma l ON l.id = w.lemma_id
       LEFT JOIN ar_ling_sarf_wazn s ON s.id = w.wazn_id LEFT JOIN ar_ling_gram_term g ON g.id = w.gram_term_ref
       LEFT JOIN ar_ling_gram_term tr ON tr.id = w.transitivity_ref LEFT JOIN ar_ling_gram_term j ON j.id = w.jumud_ref
      WHERE l.root_id = ? AND w.status = 'live' ORDER BY l.is_quran_word DESC, l.frequency_quran DESC`, [uid]).catch(softFail([])))
    .map((r) => ({ ar: r.lemma_text, label: r.wazn_ar, en: r.class_en, note: r.class_ar,
                   extra: { lemmaId: r.lemma_id, baseVerb: r.base_verb, transitivity: r.transitivity, jumud: r.jumud, quote: r.quote_ar, quran: !!r.is_quran_word },
                   source: r.source_slug ? { slug: r.source_slug, book: bookAr(r.source_slug), root: '' } : null })),
  // every grammar label from the GT registry (owner, 2026-12-02: "scalable — all GT"): the form's family name, the
  // transitivity and the route that carries the verb to its object, each by its GT id, never a raw key
  '20-GOV': async (env, root) => (await query<{ verb_ar: string; form_ar: string | null; form_en: string | null; trans_ar: string | null; trans_en: string | null;
      route_ar: string | null; route_en: string | null; harf: string | null; meaning_en: string | null; qr_ref: string | null }>(env.DB_AL,
    `SELECT t.verb_ar, f.name_ar AS form_ar, f.name_en AS form_en, tr.name_ar AS trans_ar, tr.name_en AS trans_en,
            ro.name_ar AS route_ar, ro.name_en AS route_en, t.harf, t.meaning_en, t.qr_ref
       FROM ar_ling_root_lemma_tadiya t
       LEFT JOIN ar_ling_gram_term f ON f.id = 'GT:form_family:form_' || lower(t.verb_form)
       LEFT JOIN ar_ling_gram_term tr ON tr.id = t.transitivity_term_id
       LEFT JOIN ar_ling_gram_term ro ON ro.id = t.taddiya_route_term_id
      WHERE t.root_norm = ? AND t.status <> 'rejected' ORDER BY t.sort_order`, [root]).catch(softFail([])))
    .map((r) => ({ ar: r.verb_ar, label: r.form_ar ?? r.form_en, en: [r.trans_en, r.route_en].filter(Boolean).join(' · ') || r.meaning_en,
                   note: [r.trans_ar, r.route_ar, r.harf && r.harf !== '—' ? r.harf : null].filter(Boolean).join(' · '), ref: r.qr_ref,
                   meaning: r.meaning_en, harf: r.harf && r.harf !== '—' ? r.harf : null })),
  '24-ILAL': async (env, root) => (await query<{ lemma_text: string | null; rule_name: string | null; rule_description_md: string | null; example_before: string | null; example_after: string | null;
      surface_before: string | null; surface_after: string | null }>(env.DB_AL,
    `SELECT l.lemma_text, r.rule_name, r.rule_description_md, r.example_before, r.example_after, a.surface_before, a.surface_after
       FROM ar_ling_root_lemma_ilal_apply a LEFT JOIN ar_ling_root_lemma_ilal r ON r.id = a.rule_id LEFT JOIN ar_ling_root_lemma l ON l.id = a.lemma_id
      WHERE a.root_norm = ? AND a.status = 'live' ORDER BY a.lemma_id, a.step_no`, [root]).catch(softFail([])))
    .map((r) => ({ ar: r.lemma_text, label: r.rule_name, en: r.rule_description_md,
                   note: (r.surface_before && r.surface_after) ? `${r.surface_before} → ${r.surface_after}` : (r.example_before && r.example_after ? `${r.example_before} → ${r.example_after}` : null) })),
  '02-VARI': async (env, _root, uid) => (await query<{ variant_text: string; variant_type: string | null; note_md: string | null }>(env.DB_AL,
    `SELECT variant_text, variant_type, note_md FROM ar_ling_root_lugha WHERE root_id = ? AND COALESCE(variant_type, '') NOT LIKE 'final:%'`, [uid]).catch(softFail([])))
    .map((r) => ({ ar: r.variant_text, label: r.variant_type, note: r.note_md })),
  '30-KIN': async (env, root) => (await query<{ antonym_ar: string; antonym_en: string | null; note_en: string | null; for_word_ar: string | null; for_word_en: string | null }>(env.DB_AL,
    `SELECT antonym_ar, antonym_en, note_en, for_word_ar, for_word_en FROM ar_ling_root_didd WHERE root_norm = ? AND status = 'live' ORDER BY sort_order`, [root]).catch(softFail([])))
    .map((r) => ({ ar: r.antonym_ar, en: r.antonym_en, note: r.note_en, extra: { forAr: r.for_word_ar, forEn: r.for_word_en } })),
  '06-TAQL': async (env, _root, uid) => {
    const g = await query<{ group_key: string }>(env.DB_AL, `SELECT group_key FROM ar_ling_root_taqalib WHERE used_root_id = ? LIMIT 1`, [uid]).catch(softFail([]));
    if (!g[0]) return [];
    return (await query<{ permutation: string; is_used: number }>(env.DB_AL,
      `SELECT permutation, is_used FROM ar_ling_root_taqalib WHERE group_key = ? ORDER BY perm_index`, [g[0].group_key]).catch(softFail([])))
      .map((r) => ({ ar: r.permutation, label: r.is_used ? 'a root' : 'not used' }));
  },
  '52-SCHOL': async (env, root) => (await query<{ title_en: string | null; source_slug: string | null; body_plain: string | null; body_md: string | null }>(env.DB_AL,
    `SELECT title_en, source_slug, body_plain, body_md FROM ar_ling_root_scholarship WHERE root_norm = ? AND status = 'live'`, [root]).catch(softFail([])))
    .map((r) => ({ en: sentences(r.body_plain ?? r.body_md ?? '', 320), label: r.title_en,
                   source: r.source_slug ? { slug: r.source_slug, book: bookName(r.source_slug), root } : null })),
  '72-MEM': async (env, root) => (await query<{ title_en: string | null; body_en: string | null; lemma_ar: string | null }>(env.DB_AL,
    `SELECT title_en, body_en, lemma_ar FROM ar_ling_learn_memlet WHERE root_norm = ? AND status = 'live' ORDER BY memlet_key`, [root]).catch(softFail([])))
    .map((r) => ({ label: r.title_en, en: r.body_en, ar: r.lemma_ar })),
};

export function rootPresentRoutes(router: Router<ArLinguisticsEnv>) {
  // GET /al/root/lane-forms/:root — Lane's article as each form's (and each noun's) range of meaning: label, the Arabic
  // use Lane glosses, his English (lib/lane-senses.ts). Read straight from his blocks, so every root Lane files has it.
  // GET /al/lemma/present — the root layers a word's page draws under each verb form, in order, with their shape and
  // title (ar_ling_reg_sub_layer.lemma_present_json, 0232): the lemma page follows the registry, as the root page does.
  router.get('/al/lemma/present', (req, env) => cached(req, async () => {
    const rows = await query<{ sub_code: string; lemma_present_json: string | null }>(env.DB_AL,
      `SELECT sub_code, lemma_present_json FROM ar_ling_reg_sub_layer WHERE status = 'live' AND lemma_present_json IS NOT NULL`)
      .catch(softFail([] as { sub_code: string; lemma_present_json: string | null }[]));
    const layers = rows.flatMap((r) => { try { return [{ code: r.sub_code, ...JSON.parse(r.lemma_present_json ?? '{}') }]; } catch { return []; } })
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    return ok({ layers });
  }, { browser: 60, edge: 3600 }));

  // the extractor's version is part of the cache key: a better reading of Lane is never served from an older one
  const LANE_V = '2026-12-02c';
  const laneKey = (req: Request) => { const u = new URL(req.url); u.searchParams.set('v', LANE_V); return new Request(u.toString(), req); };
  router.get('/al/root/lane-forms/:root', (req, env, params) => cached(laneKey(req), async () => {
    const root = decodeURIComponent(params.root ?? '').trim();
    if (!root) return badRequest('root required');
    const blocks = await query<LaneBlock>(env.DB_AL,
      `SELECT b.block_type, b.text_plain FROM ar_ling_lexicon_block b JOIN ar_ling_lexicon_entry e ON e.id = b.root_entry_id
        WHERE e.source_slug = 'lane_lexicon' AND e.root_norm = ? AND b.origin != 'derived' AND b.block_type IN ('entry_header', 'definition')
        ORDER BY b.block_seq`, [root]).catch(softFail([] as LaneBlock[]));
    return ok({ root, sections: laneSections(blocks).map((x) => ({ ...x, roman: laneRoman(x.form) })) });
  }, { browser: 60, edge: 86400 }));

  router.get('/al/root/present/:root', (req, env, params) => cached(req, async () => {
    const root = decodeURIComponent(params.root ?? '').trim();
    if (!root) return badRequest('root required');
    const [reg, ids] = await Promise.all([
      query<Reg>(env.DB_AL, `SELECT sub_code, present_part, present_shape, present_title_en, present_title_ar, present_icon, present_order, present_max, present_item_icon
                               FROM ar_ling_reg_sub_layer WHERE status = 'live' AND present_part IS NOT NULL ORDER BY present_order`).catch(softFail([] as Reg[])),
      query<{ id: string }>(env.DB_AL, `SELECT id FROM ar_ling_roots WHERE root_text = ? LIMIT 1`, [root]).catch(softFail([] as { id: string }[])),
    ]);
    const uid = ids[0]?.id ?? '';
    const layers = await Promise.all(reg.filter((r) => READERS[r.sub_code]).map(async (r) => ({
      code: r.sub_code, part: r.present_part, shape: r.present_shape, title: r.present_title_en, titleAr: r.present_title_ar,
      icon: r.present_icon, order: r.present_order, max: r.present_max, itemIcon: r.present_item_icon, rows: await READERS[r.sub_code](env, root, uid),
    })));
    return ok({ root, rootUid: uid || null, layers: layers.filter((l) => l.rows.length) });
  }, { browser: 60, edge: 3600 }));
}
