import type { Router } from '../../../shared/src/router';
import { ok, notFound } from '../../../shared/src/response';
import { query, queryOne } from '../../../shared/src/db';
import type { WorldviewEnv } from '../env';
import { dual } from './prefix';

// Big questions: the Worldview topics that stand on their own (Faiths ▸ Big questions).
//
// A topic drawn from one book (source_id set) stays with that book on Questions & claims. A topic with no book is a
// question every faith answers (the creation story, …): it is listed here, by itself, with no row to add per topic.
// Related topics hang under it through wv_topics.parent_id and open the same way, one level at a time.

interface TopicRow { id: string; title: string; title_ar: string | null; topic_domain: string | null;
  description_md: string | null; parent_id: string | null; main: string | null; questions: number; children: number }
interface QuestionRow { id: string; question_text: string; question_type: string | null; status: string | null }

const CARD = `SELECT t.id, t.title, t.title_ar, t.topic_domain, t.description_md, t.parent_id,
                     (SELECT q.question_text FROM wv_questions q WHERE q.topic_id = t.id
                       ORDER BY q.question_type = 'central' DESC, q.created_at, q.id LIMIT 1) AS main,
                     (SELECT count(*) FROM wv_questions q WHERE q.topic_id = t.id) AS questions,
                     (SELECT count(*) FROM wv_topics c WHERE c.parent_id = t.id) AS children
                FROM wv_topics t`;

const card = (t: TopicRow) => ({
  id: t.id, title: t.title, title_ar: t.title_ar, domain: t.topic_domain, description: t.description_md,
  main: t.main, questions: t.questions, children: t.children,
});

/** The one reader's document (kmaps-ios KMReader): its head, and its body in the reader markdown the app draws. */
interface ReaderDocument {
  docId: string; slug: string | null; title: string; titleAr: string | null; kicker: string | null; badge: string | null;
  facts: string[] | null; tags: string[]; minutes: number; body: string; tint?: string | null;
}

const readerLink = (id: string) => `com.kmaps.app://reader/wv/reader/big-question/${encodeURIComponent(id)}`;
const comparisonLink = (id: string) => `com.kmaps.app://reader/wv/reader/comparison/${encodeURIComponent(id)}`;
const unitLink = (unit: string, at?: string) =>
  `com.kmaps.app://wv/unit/${encodeURIComponent(unit)}${at ? `/${encodeURIComponent(at)}` : ''}`;
const minutesOf = (body: string) => Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 200));
const titleCase = (s: string) => s.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export function bigQuestionRoutes(router: Router<WorldviewEnv>) {
  dual(router, 'get', '/big-questions', async (_req, env) => {
    const rows = await query<TopicRow>(env.DB_WV,
      `${CARD} WHERE t.source_id IS NULL AND t.parent_id IS NULL ORDER BY t.title`);
    return ok({ topics: rows.map(card) });
  });

  dual(router, 'get', '/big-questions/:id', async (_req, env, { id }) => {
    const page = await topicPage(env, id);
    if (!page) return notFound(`topic ${id}`);
    const { t, questions, children, trail } = page;
    return ok({
      topic: card(t),
      trail,
      questions: questions.map((q) => ({ id: q.id, text: q.question_text, type: q.question_type, status: q.status })),
      children: children.map(card),
    });
  });

  // One topic as the one reader reads it: the main question in a panel, the write-up, any other questions, then the
  // topics that grow from it — each a link that opens in the same reader.
  dual(router, 'get', '/reader/big-question/:id', async (_req, env, { id }) => {
    const page = await topicPage(env, id);
    if (!page) return notFound(`topic ${id}`);
    const { t, questions, children, trail } = page;
    const main = questions.find((q) => q.question_type === 'central') ?? questions[0];
    const rest = questions.filter((q) => q !== main);
    const parts: string[] = [];
    if (main) parts.push(`> **Main question**\n>\n> ${main.question_text.trim()}`);
    const { text, named } = await linkify(env, t.description_md ?? '', new Map(children.map((c) => [c.id, c.title])));
    if (text.trim()) parts.push(text.trim());
    if (rest.length) parts.push(`## ${rest.length === 1 ? 'Another question' : 'More questions'}\n\n${rest.map((q) => `- ${q.question_text.trim()}`).join('\n')}`);
    const unnamed = children.filter((c) => !named.includes(c.id));
    if (unnamed.length) {
      parts.push(`## Related topics\n\n${unnamed.map((c) => `- [${c.title}](${readerLink(c.id)})${c.main ? ` · ${c.main}` : ''}`).join('\n')}`);
    }
    const body = parts.join('\n\n');
    const doc: ReaderDocument = {
      docId: t.id, slug: null, title: t.title, titleAr: t.title_ar,
      kicker: ['Big questions', ...trail.map((c) => c.title)].join(' › '),
      badge: t.topic_domain ? titleCase(t.topic_domain) : null,
      facts: null, tags: [], minutes: minutesOf(body), body,
    };
    return ok(doc);
  });

  // One comparison as the one reader reads it: what it sets side by side, then each account in turn with its answer
  // on every axis (a phone is too narrow for the whole grid as one table).
  dual(router, 'get', '/reader/comparison/:id', async (_req, env, { id }) => {
    const c = await queryOne<{ id: string; title: string; description_md: string | null; meta_json: string | null }>(env.DB_WV,
      `SELECT id, title, description_md, meta_json FROM wv_comparisons WHERE id = ? OR slug = ?`, [id, id]);
    if (!c) return notFound(`comparison ${id}`);
    const [axes, rows, cells] = await Promise.all([
      query<{ id: string; axis_label: string }>(env.DB_WV,
        `SELECT id, axis_label FROM wv_comparison_axes WHERE comparison_id = ? ORDER BY sort_order, id`, [c.id]),
      query<{ id: string; row_label: string }>(env.DB_WV,
        `SELECT id, row_label FROM wv_comparison_rows WHERE comparison_id = ? ORDER BY sort_order, id`, [c.id]),
      query<{ row_id: string; axis_id: string; cell_text: string | null; tension_note: string | null }>(env.DB_WV,
        `SELECT row_id, axis_id, cell_text, tension_note FROM wv_comparison_cells WHERE comparison_id = ?`, [c.id]),
    ]);
    const cell = new Map(cells.map((x) => [`${x.row_id}|${x.axis_id}`, x]));
    // the topic it belongs to heads the page, as the topic's own trail does
    let topicId: string | null = null;
    try { topicId = (JSON.parse(c.meta_json ?? '{}') as { topic_id?: string }).topic_id ?? null; } catch { /* no topic */ }
    const topic = topicId ? await queryOne<{ id: string; title: string }>(env.DB_WV, `SELECT id, title FROM wv_topics WHERE id = ?`, [topicId]) : null;
    const parts: string[] = [];
    const { text } = await linkify(env, c.description_md ?? '', new Map());
    if (text.trim()) parts.push(text.trim());
    for (const r of rows) {
      const lines = axes.flatMap((a) => {
        const x = cell.get(`${r.id}|${a.id}`);
        if (!x?.cell_text?.trim()) return [];
        return [`- **${a.axis_label}:** ${x.cell_text.trim()}${x.tension_note?.trim() ? ` (${x.tension_note.trim()})` : ''}`];
      });
      if (!lines.length) continue;
      parts.push(`### ${r.row_label}\n\n${lines.join('\n')}`);
    }
    const body = parts.join('\n\n');
    const doc: ReaderDocument = {
      docId: c.id, slug: null, title: c.title, titleAr: null,
      kicker: ['Big questions', ...(topic ? [topic.title] : [])].join(' › '),
      badge: null, facts: null, tags: [], minutes: minutesOf(body), body,
    };
    return ok(doc);
  });
}

/** A write-up names other pages as [[id]] or [[id|words]]: a topic, a comparison, a passage of a text kept in WV
 *  (wv-corp-…:Genesis.1.1) or a whole text (wv-corp-plato-timaeus). Each becomes a link under its own name; an id
 *  that names nothing is dropped to its words, never shown raw. */
export async function linkify(env: WorldviewEnv, md: string, known: Map<string, string>) {
  const re = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  const named = [...new Set([...md.matchAll(re)].map((m) => m[1]!.trim()))];
  const links = new Map<string, { title: string; url: string }>();
  for (const [id, title] of known) links.set(id, { title, url: readerLink(id) });
  const ask = named.filter((n) => !links.has(n));
  if (ask.length) {
    const qs = ask.map(() => '?').join(', ');
    const [topics, comps, blocks, units] = await Promise.all([
      query<{ id: string; title: string }>(env.DB_WV, `SELECT id, title FROM wv_topics WHERE id IN (${qs})`, ask),
      query<{ id: string; title: string }>(env.DB_WV, `SELECT id, title FROM wv_comparisons WHERE id IN (${qs})`, ask),
      query<{ id: string; unit: string | null; cite: string }>(env.DB_WV,
        `SELECT id, corpus_unit_id AS unit, cite_raw AS cite FROM wv_corpus_block WHERE id IN (${qs})`, ask),
      // a whole text opens at its first part
      query<{ id: string; title: string; unit: string | null }>(env.DB_WV,
        `SELECT c.id, c.title, (SELECT u.id FROM wv_corpus_units u WHERE u.corpus_id = c.id AND u.parent_id IS NULL
                                  ORDER BY u.unit_index, u.id LIMIT 1) AS unit
           FROM wv_scriptural_corpora c WHERE c.id IN (${qs})`, ask),
    ]);
    for (const r of topics) links.set(r.id, { title: r.title, url: readerLink(r.id) });
    for (const r of comps) links.set(r.id, { title: r.title, url: comparisonLink(r.id) });
    for (const r of blocks) if (r.unit) links.set(r.id, { title: r.cite, url: unitLink(r.unit, r.id) });
    for (const r of units) if (r.unit) links.set(r.id, { title: r.title, url: unitLink(r.unit) });
  }
  const text = md.replace(re, (_m, ref: string, words?: string) => {
    const l = links.get(ref.trim());
    const label = words?.trim() || l?.title || '';
    return l ? `[${label}](${l.url})` : label;
  });
  return { text, named };
}

async function topicPage(env: WorldviewEnv, id: string) {
  const t = await queryOne<TopicRow>(env.DB_WV, `${CARD} WHERE t.id = ?`, [id]);
  if (!t) return null;
  const [questions, children, trail] = await Promise.all([
    // the main question first, then the rest as they were added
    query<QuestionRow>(env.DB_WV,
      `SELECT id, question_text, question_type, status FROM wv_questions WHERE topic_id = ?
        ORDER BY question_type = 'central' DESC, created_at, id`, [id]),
    query<TopicRow>(env.DB_WV, `${CARD} WHERE t.parent_id = ? ORDER BY t.title`, [id]),
    query<{ id: string; title: string }>(env.DB_WV,
      `WITH RECURSIVE up(id, title, parent_id, depth) AS (
         SELECT id, title, parent_id, 0 FROM wv_topics WHERE id = (SELECT parent_id FROM wv_topics WHERE id = ?)
         UNION ALL
         SELECT p.id, p.title, p.parent_id, up.depth + 1 FROM wv_topics p JOIN up ON p.id = up.parent_id WHERE up.depth < 8)
       SELECT id, title FROM up ORDER BY depth DESC`, [id]),
  ]);
  return { t, questions, children, trail };
}
