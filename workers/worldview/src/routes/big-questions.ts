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
    // the write-up names other topics as [[id]]: each becomes a link that opens in the same reader
    const named = [...new Set([...(t.description_md ?? '').matchAll(/\[\[([^\]|]+)\]\]/g)].map((m) => m[1]!.trim()))];
    const titles = new Map(children.map((c) => [c.id, c.title]));
    const missing = named.filter((n) => !titles.has(n));
    if (missing.length) {
      for (const r of await query<{ id: string; title: string }>(env.DB_WV,
        `SELECT id, title FROM wv_topics WHERE id IN (${missing.map(() => '?').join(', ')})`, missing)) titles.set(r.id, r.title);
    }
    const text = (t.description_md ?? '').replace(/\[\[([^\]|]+)\]\]/g, (_m, ref: string) =>
      titles.has(ref.trim()) ? `[${titles.get(ref.trim())}](${readerLink(ref.trim())})` : ref);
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
