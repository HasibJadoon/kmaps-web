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
  description_md: string | null; parent_id: string | null; questions: number; children: number }
interface QuestionRow { id: string; question_text: string; question_type: string | null; status: string | null }

const CARD = `SELECT t.id, t.title, t.title_ar, t.topic_domain, t.description_md, t.parent_id,
                     (SELECT count(*) FROM wv_questions q WHERE q.topic_id = t.id) AS questions,
                     (SELECT count(*) FROM wv_topics c WHERE c.parent_id = t.id) AS children
                FROM wv_topics t`;

const card = (t: TopicRow) => ({
  id: t.id, title: t.title, title_ar: t.title_ar, domain: t.topic_domain, description: t.description_md,
  questions: t.questions, children: t.children,
});

export function bigQuestionRoutes(router: Router<WorldviewEnv>) {
  dual(router, 'get', '/big-questions', async (_req, env) => {
    const rows = await query<TopicRow>(env.DB_WV,
      `${CARD} WHERE t.source_id IS NULL AND t.parent_id IS NULL ORDER BY t.title`);
    return ok({ topics: rows.map(card) });
  });

  dual(router, 'get', '/big-questions/:id', async (_req, env, { id }) => {
    const t = await queryOne<TopicRow>(env.DB_WV, `${CARD} WHERE t.id = ?`, [id]);
    if (!t) return notFound(`topic ${id}`);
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
    return ok({
      topic: card(t),
      trail,
      questions: questions.map((q) => ({ id: q.id, text: q.question_text, type: q.question_type, status: q.status })),
      children: children.map(card),
    });
  });
}
