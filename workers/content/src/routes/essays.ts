import type { Router } from '../../../shared/src/router';
import { notFound, ok, unauthorized } from '../../../shared/src/response';
import { execute, query, queryOne } from '../../../shared/src/db';
import { actorRef } from '../../../shared/src/auth';
import type { ContentEnv } from '../env';

// Essays: long-form reading (a key term told in full), authored once and read by everyone — a cm_documents row of
// doc_type 'essay' with its markdown in one 'markdown' block. The class path links a key term's essay as a node to
// read before its slides and drills; the app lays the markdown out itself (headings, verse panels, notes).

/// A root page's pictures, first one its hero: the ones its presentation doc names (meta.images), then its essay's.
/// A presentation doc may hold pictures alone — with no nodes, the page stays composed from the root's data.
export function rootImages(presMeta: string | null | undefined, essayBody: string | null | undefined): Array<{ alt: string; url: string }> {
  let own: Array<{ alt?: unknown; url?: unknown }> = [];
  try { const x = (JSON.parse(presMeta || '{}') as { images?: unknown }).images; if (Array.isArray(x)) own = x; } catch { /* a broken meta names no pictures */ }
  const all = [...own.filter((i) => i && typeof i.url === 'string' && i.url).map((i) => ({ alt: typeof i.alt === 'string' ? i.alt : '', url: i.url as string })),
               ...[...(essayBody ?? '').matchAll(/^::image\[(.*)\]\((\S+)\)$/gm)].map((m) => ({ alt: m[1], url: m[2] }))];
  return all.filter((x, i) => all.findIndex((y) => y.url === x.url) === i);
}

export function essayRoutes(router: Router<ContentEnv>) {
  // a passage's essays, each with the word it is written about. A key term's essay is the term's, shared by every sūra
  // (owner, 2026-10-24): it is found by its lemmas (meta.lemmas, as qr_word_occurrence spells them) wherever the passage
  // holds one — the caller sends the passage's lemmas — and the class path places it in the sentence that holds the
  // word. An older essay tied to one passage (meta.passage_id) still comes with that passage, at its meta anchor.
  router.get('/cm/essays', async (req, env) => {
    const u = new URL(req.url);
    const passage = u.searchParams.get('passage');
    const lemmas = (u.searchParams.get('lemmas') ?? '').split(',').map((x) => x.trim()).filter(Boolean);
    if (!passage && !lemmas.length) return ok({ essays: [] });
    const rows = await query<{ slug: string; title: string; title_ar: string | null; meta_json: string | null }>(env.DB_CM,
      `SELECT slug, title, title_ar, meta_json FROM cm_documents
        WHERE doc_type = 'essay' AND publication_state = 'published'
          AND (json_extract(meta_json, '$.passage_id') = ?
               OR EXISTS (SELECT 1 FROM json_each(meta_json, '$.lemmas') j WHERE j.value IN (SELECT value FROM json_each(?))))
        ORDER BY json_extract(meta_json, '$.anchor'), slug`, [passage ?? '', JSON.stringify(lemmas)]);
    return ok({ essays: rows.map((r) => {
      let m: Record<string, unknown> = {};
      try { m = JSON.parse(r.meta_json ?? '{}'); } catch { /* keep empty */ }
      return { slug: r.slug, title: r.title, titleAr: r.title_ar, termKey: m.term_key ?? null, termEn: m.term_en ?? null,
               anchor: m.anchor ?? null, lemmas: Array.isArray(m.lemmas) ? m.lemmas : [] };
    }) });
  });

  // A root's presentation (owner, 2026-12-02: the Root Synthesis view "proper, with images and infographics … narrative
  // nodes … any root content linked here"): its authored narrative nodes (a 'root_presentation' doc, one cm_blocks row a
  // node: block_type = kind, content_text = its line, attrs_json = how it is shown), its essay, its story deck and the
  // essay's pictures — all found by the AL root id the docs carry (meta.root_uids). A doc about this one root first.
  router.get('/cm/roots/:uid/presentation', async (_req, env, params) => {
    const uid = decodeURIComponent(params.uid ?? '').trim();
    if (!uid) return ok({ nodes: [], parts: null, essay: null, deck: null, images: [] });
    const rows = await query<{ doc_id: string; doc_type: string; slug: string; title: string; meta_json: string | null; slides: number; body: string | null }>(env.DB_CM,
      `SELECT d.doc_id, d.doc_type, d.slug, d.title, d.meta_json,
              (SELECT COUNT(*) FROM cm_blocks b WHERE b.doc_id = d.doc_id) AS slides,
              CASE WHEN d.doc_type = 'essay' THEN (SELECT b.content_text FROM cm_blocks b WHERE b.doc_id = d.doc_id AND b.block_type = 'markdown'
                                                  ORDER BY b.seq_order LIMIT 1) END AS body
         FROM cm_documents d
        WHERE d.doc_type IN ('essay', 'deck', 'root_presentation') AND d.publication_state = 'published'
          AND EXISTS (SELECT 1 FROM json_each(d.meta_json, '$.root_uids') j WHERE j.value = ?)
        ORDER BY (json_array_length(d.meta_json, '$.root_uids') = 1) DESC, d.updated_at DESC`, [uid]);
    const pick = (t: string) => rows.find((r) => r.doc_type === t) ?? null;
    const essay = pick('essay'), deck = pick('deck'), pres = pick('root_presentation');
    let nodes: unknown[] = [], parts: unknown = null;
    if (pres) {
      const blocks = await query<{ block_type: string; content_text: string | null; attrs_json: string }>(env.DB_CM,
        `SELECT block_type, content_text, attrs_json FROM cm_blocks WHERE doc_id = ? ORDER BY seq_order`, [pres.doc_id]);
      nodes = blocks.map((b) => {
        let a: Record<string, unknown> = {};
        try { a = JSON.parse(b.attrs_json || '{}'); } catch { /* a broken node shows its line only */ }
        return { ...a, kind: b.block_type, text: b.content_text ?? (a.text as string | undefined) ?? null };
      });
      try { parts = (JSON.parse(pres.meta_json ?? '{}') as { parts?: unknown }).parts ?? null; } catch { parts = null; }
    }
    const images = rootImages(pres?.meta_json, essay?.body);
    return ok({ nodes, parts, essay: essay ? { slug: essay.slug, title: essay.title } : null,
                deck: deck ? { slug: deck.slug, title: deck.title, slides: deck.slides } : null, images });
  });

  router.get('/cm/essays/:slug', async (_req, env, params) => {
    const row = await queryOne<{ doc_id: string; slug: string; title: string; title_ar: string | null; meta_json: string | null; body: string | null }>(
      env.DB_CM,
      `SELECT d.doc_id, d.slug, d.title, d.title_ar, d.meta_json,
              (SELECT b.content_text FROM cm_blocks b WHERE b.doc_id = d.doc_id AND b.block_type = 'markdown' ORDER BY b.seq_order LIMIT 1) AS body
         FROM cm_documents d WHERE d.doc_type = 'essay' AND (d.slug = ? OR d.doc_id = ?) LIMIT 1`,
      [params.slug, params.slug]);
    if (!row || !row.body) return notFound(`essay ${params.slug}`);
    let meta: Record<string, unknown> = {};
    try { meta = JSON.parse(row.meta_json ?? '{}'); } catch { /* keep empty */ }
    return ok({ docId: row.doc_id, slug: row.slug, title: row.title, titleAr: row.title_ar, kicker: meta.kicker ?? null,
                minutes: Math.max(1, Math.round(row.body.split(/\s+/).length / 220)), body: row.body,
                voice: await docVoice(env.DB_CM, row.doc_id) });
  });

  // Ask for a doc to be read aloud: it joins the queue the voicing runner works through. Asking again for a doc that
  // is done re-voices it (the runner keeps every clip whose text has not changed).
  router.post('/cm/docs/:id/voice', async (req, env, params) => {
    const user = actorRef(req);
    if (!user) return unauthorized('Authenticated user required');
    const doc = await queryOne<{ doc_id: string }>(env.DB_CM,
      `SELECT doc_id FROM cm_documents WHERE doc_id = ? OR slug = ? LIMIT 1`, [params.id, params.id]);
    if (!doc) return notFound(`doc ${params.id}`);
    await execute(env.DB_CM,
      `INSERT INTO cm_doc_voice (doc_id, status, requested_at, requested_by) VALUES (?, 'queued', datetime('now'), ?)
       ON CONFLICT(doc_id) DO UPDATE SET status = CASE WHEN status = 'voicing' THEN status ELSE 'queued' END,
         requested_at = datetime('now'), requested_by = excluded.requested_by, error = NULL`,
      [doc.doc_id, user]);
    return ok({ voice: await docVoice(env.DB_CM, doc.doc_id) });
  });
}

export interface DocVoice {
  status: string;
  /** The doc read aloud, a clip per section, in order — present once voiced (kept while a new voicing runs). */
  sections: Array<{ title: string; url: string; seconds: number }>;
  seconds: number;
}

/// A doc's voice and its place in the queue; null when nobody has asked for it.
export async function docVoice(db: D1Database, docId: string): Promise<DocVoice | null> {
  const v = await queryOne<{ status: string; sections_json: string | null }>(db,
    `SELECT status, sections_json FROM cm_doc_voice WHERE doc_id = ?`, [docId]);
  if (!v) return null;
  let sections: DocVoice['sections'] = [];
  try { sections = JSON.parse(v.sections_json ?? '[]'); } catch { /* none yet */ }
  return { status: v.status, sections, seconds: Math.round(sections.reduce((n, s) => n + (s.seconds || 0), 0)) };
}
