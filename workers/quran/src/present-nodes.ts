// A page as a tree of presentation nodes (owner, 2026-12-02: "everything from root-layer presentation nodes — recursive,
// node based, root or lemma"). The build step composes a root's or a word's page from the AL root layers, then cuts it
// here into nodes: the page node (its head) → its `##` bands → `###` sections → `####` sub-sections. Each node names
// the root layer it presents, the books it cites and its Qurʾān links (opened only when tapped). The seeder stores them
// in AL (ar_ling_present_node); the reader pages then read only those rows.

export type PresentNode = {
  id: string; parent_id: string | null; page_id: string; seq: number; depth: number; kind: 'page' | 'band' | 'section' | 'block';
  scope: 'root' | 'lemma'; root_norm: string; lemma_id: string | null; sub_code: string | null;
  title_en: string | null; title_ar: string | null; icon: string | null; anchor: string | null;
  body_md: string; head_json: string | null; refs_json: string; ui_json?: string | null;
};

export type PresentRef = { t: string; ref?: string; id?: string; source?: string; book?: string; root?: string };

export const rootPageId = (root: string) => `PN:root:${root}`;
export const lemmaPageId = (id: string) => `PN:lemma:${id}`;

const AR = /[؀-ۿ]/;

/// The root layer a band or section presents: by its anchor first, then by words in its title, else its parent's.
const BY_ANCHOR: Record<string, string> = {
  'part-I': '12-ASL', 'part-II': '16-TAT', 'part-III': '200-LEM', 'part-IV': '40-LINK', 'part-V': '30-KIN', 'part-VI': '10-DNA',
  what: '200-LEM', arc: '17-ARC', ranges: '14-SENSE', senses: '14-SENSE', lane: '010-SRC', plurals: '200-LEM', tables: '22-BAB',
  preps: '20-GOV', uses: '20-GOV', near: '80-KIN', opposites: '30-KIN', expressions: '82-EXPR',
};
const BY_TITLE: Array<[RegExp, string]> = [
  [/\bin lane\b|عند لين|^لين/i, '010-SRC'], [/preposition|التعدية/i, '20-GOV'], [/range of meaning|نطاق المعنى/i, '14-SENSE'],
  [/dictionar|in every book|المعاجم/i, '010-SRC'], [/verb|grid|family|الصرف/i, '22-BAB'], [/words|lemma|اللفظ/i, '200-LEM'],
  [/opposite|ضد/i, '30-KIN'], [/near|synonym/i, '80-KIN'], [/expression|تعبير/i, '82-EXPR'], [/sound change|iʿlāl|إعلال/i, '24-ILAL'],
  [/variant|لغات/i, '02-VARI'], [/field|حقل/i, '32-FIELD'], [/axes|moves along|محاور/i, '15-AXIS'], [/grew|evolution|تطور/i, '16-TAT'],
  [/arc|path|المسار/i, '17-ARC'], [/aṣl|first meaning|the picture|الأصل/i, '12-ASL'], [/scholar|علماء/i, '52-SCHOL'],
  [/permutation|تقاليب/i, '06-TAQL'], [/meaning|معان/i, '14-SENSE'], [/more on this root|stories|slides/i, '40-LINK'],
  [/memor|remember/i, '72-MEM'], [/dna|in one view|seen whole/i, '10-DNA'],
];
function layerOf(anchor: string | null, title: string, parent: string | null): string | null {
  if (anchor && BY_ANCHOR[anchor]) return BY_ANCHOR[anchor];
  return BY_TITLE.find(([r]) => r.test(title))?.[1] ?? parent;
}

/// "  :icon: English · العربية {#anchor}" → its parts.
function heading(text: string) {
  let t = text.trim(), icon: string | null = null, anchor: string | null = null;
  const a = t.match(/\s*\{#([^}\s]+)\}\s*$/); if (a) { anchor = a[1]; t = t.slice(0, a.index).trim(); }
  const i = t.match(/^:([a-z0-9.]+):\s*/); if (i) { icon = i[1]; t = t.slice(i[0].length); }
  const parts = t.split(' · ');
  const k = parts.findIndex((p, j) => j > 0 && AR.test(p) && !/[A-Za-z]/.test(p));
  const title_en = k > 0 ? parts.slice(0, k).join(' · ') : t;
  const title_ar = k > 0 ? parts.slice(k).join(' · ') : null;
  return { icon, anchor, title_en: title_en || null, title_ar, raw: t };
}

/// Every reference a node makes, typed, for backlinks — read from its app links (com.kmaps.app://…), once each.
export function refsOf(md: string): PresentRef[] {
  const out: PresentRef[] = [];
  const seen = new Set<string>();
  const add = (r: PresentRef) => { const k = JSON.stringify(r); if (!seen.has(k)) { seen.add(k); out.push(r); } };
  const dec = (x: string) => { try { return decodeURIComponent(x); } catch { return x; } };
  for (const m of md.matchAll(/com\.kmaps\.app:\/\/([^\s)\]]+)/g)) {
    const [path, query = ''] = m[1].split('?');
    const p = path.split('/').map(dec);
    switch (p[0]) {
      case 'quran': if (p[1] && p[2]) add({ t: 'quran', ref: `${p[1]}:${p[2]}` }); break;
      case 'tafsir': case 'irab': if (p[1] && p[2] && p[3]) add({ t: p[0], book: p[1], ref: `${p[2]}:${p[3]}` }); break;
      case 'lexicon': if (p[1] === 'reader' && p[2]) add({ t: 'lexicon', source: p[2], root: p[3] ?? '' }); break;
      case 'reader': {
        const [mod, , kind, a, b] = p.slice(1);
        if (mod === 'al' && kind === 'entry' && a) add({ t: 'lexicon', source: a, root: b ?? '' });
        else if (mod === 'qr' && kind === 'lemma' && a) add({ t: 'lemma', id: a });
        else if (mod === 'qr' && kind === 'root' && a) add({ t: 'root', id: a });
        else if (mod && kind) add({ t: `reader:${mod}:${kind}`, id: [a, b].filter(Boolean).join('/') });
        break;
      }
      case 'deck': case 'essay': case 'episode': case 'doc': if (p[1]) add({ t: p[0], id: p[1] }); break;
      default: if (p[0]) add({ t: p[0], id: p.slice(1).join('/') + (query ? `?${query}` : '') });
    }
  }
  return out;
}

type Doc = { body: string };

export function docNodes(doc: Doc & object, at: { scope: 'root' | 'lemma'; root: string; lemmaId?: string }): PresentNode[] {
  const pageId = at.scope === 'root' ? rootPageId(at.root) : lemmaPageId(at.lemmaId ?? '');
  const { body, ...head } = doc;
  const nodes: PresentNode[] = [];
  const make = (depth: number, parent: PresentNode | null, h: ReturnType<typeof heading> | null): PresentNode => ({
    id: depth === 0 ? pageId : `${pageId}:${nodes.length}`, parent_id: parent?.id ?? null, page_id: pageId, seq: nodes.length, depth,
    kind: depth === 0 ? 'page' : depth === 1 ? 'band' : 'section', scope: at.scope, root_norm: at.root, lemma_id: at.lemmaId ?? null,
    sub_code: depth === 0 ? (at.scope === 'root' ? '00-CORE' : '200-LEM') : layerOf(h?.anchor ?? null, h?.raw ?? '', parent?.sub_code ?? null),
    title_en: h?.title_en ?? null, title_ar: h?.title_ar ?? null, icon: h?.icon ?? null, anchor: h?.anchor ?? null,
    body_md: '', head_json: depth === 0 ? JSON.stringify(head) : null, refs_json: '[]',
  });
  const stack: PresentNode[] = [make(0, null, null)];
  nodes.push(stack[0]);
  const lines: string[][] = [[]];          // each node's body lines, by seq
  let fence = false;
  for (const line of String(body ?? '').split('\n')) {
    if (/^```/.test(line)) fence = !fence;
    const m = !fence ? line.match(/^(#{2,6})\s+(.*)$/) : null;
    if (!m) { lines[stack[stack.length - 1].seq].push(line); continue; }
    const depth = m[1].length - 1;                         // ## → 1, ### → 2, #### → 3 …
    while (stack.length > depth) stack.pop();
    while (stack.length < depth) stack.push(stack[stack.length - 1]);   // a skipped level hangs on the nearest
    const n = make(depth, stack[stack.length - 1], heading(m[2]));
    nodes.push(n); lines.push([]); stack.push(n);
  }
  for (const n of nodes) {
    n.body_md = lines[n.seq].join('\n').replace(/^\n+|\n+$/g, '');
    n.refs_json = JSON.stringify(refsOf(n.body_md));
  }
  return nodes;
}

/// The page back from its nodes: the head, then each node's heading at its depth and its body, depth-first.
export function nodesDoc(nodes: PresentNode[]): Record<string, unknown> | null {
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
  return { ...head, body: out.join('\n\n') };
}
