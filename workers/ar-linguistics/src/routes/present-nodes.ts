import type { Router } from '../../../shared/src/router';
import { ok, notFound } from '../../../shared/src/response';
import { query } from '../../../shared/src/db';
import { cached } from '../../../shared/src/cache';
import { softFail } from '../../../shared/src/soft-fail';
import type { ArLinguisticsEnv } from '../env';

// The root and word pages, read from their presentation nodes only (ar_ling_present_node, 0233): one read gathers a
// page's tree, written back out as one reader document. Backlinks come from the nodes' own references.

type Node = { id: string; parent_id: string | null; seq: number; depth: number; title_en: string | null; title_ar: string | null;
  icon: string | null; anchor: string | null; body_md: string; head_json: string | null; build_v: string };

/// The page from its nodes: the head, then each node's heading at its depth and its body, depth-first.
export function nodesDoc(nodes: Node[]): Record<string, unknown> | null {
  const ordered = [...nodes].sort((a, b) => a.seq - b.seq);
  const page = ordered.find((n) => n.depth === 0);
  if (!page) return null;
  const out: string[] = [];
  for (const n of ordered) {
    if (n.depth > 0) {
      const title = [n.title_en, n.title_ar].filter(Boolean).join(' · ');
      out.push(`${'#'.repeat(n.depth + 1)} ${n.icon ? `:${n.icon}: ` : ''}${title}${n.anchor ? ` {#${n.anchor}}` : ''}`);
    }
    if (n.body_md) out.push(n.body_md);
  }
  let head: Record<string, unknown> = {};
  try { head = JSON.parse(page.head_json ?? '{}'); } catch { head = {}; }
  // a page always names itself (the reader keys its marks and history by docId)
  return { docId: page.id, title: '', ...head, body: out.join('\n\n'), built: page.build_v };
}

export function presentNodeRoutes(router: Router<ArLinguisticsEnv>) {
  // GET /al/reader/present/:pageId — PN:root:<root> or PN:lemma:<id>
  router.get('/al/reader/present/:pageId', (req, env, params) => cached(req, async () => {
    const pageId = decodeURIComponent(params.pageId ?? '');
    const nodes = await query<Node & { ui_json: string | null; refs_json: string; sub_code: string | null; kind: string }>(env.DB_AL,
      `SELECT id, parent_id, seq, depth, kind, sub_code, title_en, title_ar, icon, anchor, body_md, head_json, ui_json, refs_json, build_v
         FROM ar_ling_present_node WHERE page_id = ? ORDER BY seq`, [pageId]).catch(softFail([] as (Node & { ui_json: string | null; refs_json: string; sub_code: string | null; kind: string })[]));
    const doc = nodesDoc(nodes);
    if (!doc) return notFound(`page ${pageId}`);
    // a page built as typed nodes is sent as they are — with its constants (link bases, labels) — and drawn by the
    // reader; a page still in markdown is sent as its body
    if (nodes.some((n) => n.ui_json)) {
      const keys = await query<{ key: string; kind: string; value_json: string }>(env.DB_AL,
        `SELECT key, kind, value_json FROM ar_ling_reg_present_key`).catch(softFail([] as { key: string; kind: string; value_json: string }[]));
      const parse = (s: string | null) => { try { return s ? JSON.parse(s) : null; } catch { return null; } };
      doc.nodes = nodes.map((n) => ({ id: n.id, parent: n.parent_id, depth: n.depth, kind: n.kind, layer: n.sub_code,
        title: { en: n.title_en, ar: n.title_ar }, icon: n.icon, anchor: n.anchor, ui: parse(n.ui_json), refs: parse(n.refs_json) ?? [] }));
      doc.bases = Object.fromEntries(keys.filter((k) => k.kind === 'link_base').map((k) => [k.key.replace(/^link:/, ''), parse(k.value_json)?.uri ?? '']));
      // labels only (part:* rows are the build's, not the page's)
      doc.labels = Object.fromEntries(keys.filter((k) => k.kind === 'label' && k.key.startsWith('label:')).map((k) => [k.key.replace(/^label:/, ''), parse(k.value_json)]));
    }
    return ok(doc);
  // one indexed read: kept a minute only, so a page rebuilt by the seeder shows at once
  }, { browser: 30, edge: 60 }));

  // GET /al/present/parts/:scope — a page's parts (title EN · AR, subtitle, tone), keyed I…VII (ar_ling_reg_present_key part:<scope>:*)
  router.get('/al/present/parts/:scope', (req, env, params) => cached(req, async () => {
    const rows = await query<{ key: string; value_json: string }>(env.DB_AL,
      `SELECT key, value_json FROM ar_ling_reg_present_key WHERE key LIKE ?`, [`part:${params.scope}:%`]).catch(softFail([] as { key: string; value_json: string }[]));
    return ok(Object.fromEntries(rows.map((r) => { const k = r.key.split(':').pop()!; try { return [k, { key: k, ...JSON.parse(r.value_json) }]; } catch { return [k, null]; } })));
  }, { browser: 60, edge: 300 }));

  // GET /al/sources/titles?slugs=a,b — each book's short Arabic title, so a page names its books, never their slugs
  router.get('/al/sources/titles', (req, env) => cached(req, async () => {
    const slugs = (new URL(req.url).searchParams.get('slugs') ?? '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 60);
    const rows = slugs.length ? await query<{ slug: string; t: string | null }>(env.DB_AL,
      `SELECT slug, COALESCE(title_short_ar, title_ar) AS t FROM ar_ling_source WHERE slug IN (SELECT value FROM json_each(?))`,
      [JSON.stringify(slugs)]).catch(softFail([] as { slug: string; t: string | null }[])) : [];
    return ok(Object.fromEntries(rows.filter((r) => r.t).map((r) => [r.slug, r.t])));
  }, { browser: 300, edge: 86400 }));

  // GET /al/present/backlinks?type=quran&key=2:183 — every node that points at it, with its page and layer
  router.get('/al/present/backlinks', (req, env) => cached(req, async () => {
    const u = new URL(req.url);
    const type = u.searchParams.get('type') ?? '', key = u.searchParams.get('key') ?? '';
    const rows = await query(env.DB_AL,
      `SELECT node_id, page_id, scope, root_norm, lemma_id, sub_code, anchor, ref_type, ref_key, ref_source, ref_book
         FROM ar_ling_present_backlink_v WHERE ref_type = ? AND (ref_key = ? OR ref_source = ?) LIMIT 500`, [type, key, key])
      .catch(softFail([] as unknown[]));
    return ok({ type, key, links: rows });
  }, { browser: 60, edge: 600 }));
}
