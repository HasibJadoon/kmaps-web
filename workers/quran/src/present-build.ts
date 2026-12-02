// The build step for a word's page (owner, 2026-12-02: "everything from presentation nodes — the worker formats
// nothing; links with base and path; JSON for the formatted UI; all labels JSON; proper headings and grouping").
// It turns the composed word (its AL layers, Lane, the Qurʾān's use) into typed nodes: each node's ui_json is the
// finished piece ({type, data}), its links point by index into its refs ({t, base, path, label}). The seeder stores
// them; the reader draws them. Part titles, subtitles and tones are data (AL ar_ling_reg_present_key part:lemma:*).
import { sarfBlock, SEAT_OF, particle, bareAr, strip, type Seat } from './reader-lexicon';
import type { PresentNode } from './present-nodes';
import { lemmaPageId } from './present-nodes';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Ref = { t: string; base: string; path: string; label?: string };
export type GT = { id: string; name_ar?: string | null; name_en?: string | null; short_ar?: string | null; short_en?: string | null;
  definition_en?: string | null; badge_color?: string | null; icon?: string | null };
export type Part = { key: string; en: string; ar: string; sub?: string | null; tone?: string | null };

/// A node being built: its UI and its own refs (links point at them by index).
class N {
  refs: Ref[] = [];
  constructor(public depth: number, public kind: string, public layer: string | null, public title: { en?: string | null; ar?: string | null },
              public ui: Any, public icon: string | null = null, public anchor: string | null = null) {}
  link(r: Ref): number { const k = this.refs.findIndex((x) => x.path === r.path && x.base === r.base); if (k >= 0) return k; this.refs.push(r); return this.refs.length - 1; }
}
const quranRef = (r: string): Ref => ({ t: 'quran', base: 'app', path: `quran/${r.replace(':', '/')}`, label: r });

/// A GT term as a pill/chip label: its names, short form, definition, colour and icon — all from the registry.
const gtLabel = (g: GT | undefined, fallbackAr = '') => g ? { gt: g.id, ar: g.name_ar ?? fallbackAr, en: g.name_en ?? null, short_ar: g.short_ar ?? null,
  def_en: g.definition_en ?? null, color: g.badge_color ?? null, icon: g.icon ?? null } : (fallbackAr ? { ar: fallbackAr } : null);

/// The usage of one verb form: alone and with each particle (meaning, kind of particle, how often, an āyah).
function usage(t: Any, meanings: Any[], constructions: Any[]) {
  const cell = (k: Seat) => { for (const row of t.table ?? []) for (const c of row ?? []) if (c?.label && SEAT_OF(c.label) === k) return strip(c.value); return ''; };
  const past = cell('past');
  const countOf = (p: string) => { const hit = constructions.filter((c) => { const m = strip(c.construction ?? '').match(/\(([^)]+)\)/); return m && particle(m[1]) === p; });
    return hit.length ? hit.reduce((n, c) => n + (Number(c.count) || 0), 0) : null; };
  const rows: Array<{ p: string; meaning: string; kind: string | null; n: number | null; quote: string | null; ref: string | null }> = [];
  for (const x of t.preps ?? []) {
    const p = particle(strip(x.prep ?? '')) ?? strip(x.prep ?? '');
    if (!p || rows.some((r) => r.p === p)) continue;
    const fromMeaning = meanings.find((m) => { const k = strip(m.ar ?? '').split(':')[0].trim().split(/\s+/); return k.length >= 2 && particle(k[1]) === p; });
    const ref = strip(x.quote ?? '').match(/(\d+:\d+)\s*$/)?.[1] ?? null;
    rows.push({ p, meaning: strip(x.meaning), kind: strip(x.name) || null, n: countOf(p) || (Number(fromMeaning?.n) || null),
                quote: x.quote ? strip(x.quote).replace(/\s*\d+:\d+\s*$/, '') : null, ref });
  }
  for (const m of meanings) {
    const toks = strip(m.ar ?? '').split(':')[0].trim().split(/\s+/);
    const p = toks.length >= 2 ? particle(toks[1]) : null;
    if (!p || rows.some((r) => r.p === p)) continue;
    rows.push({ p, meaning: strip(m.en), kind: null, n: Number(m.n) || null, quote: null, ref: (m.ayat ?? [])[0] ?? null });
  }
  const alone = (t.chips ?? []).map(strip).find((c: string) => /متعد|لازم|تعدية/.test(c)) ?? null;
  return { past, meaning: strip(t.meaning) || null, alone, rows };
}

/// The word's page as nodes, in the seven parts (an empty part is left out).
export function lemmaNodes(page: Any, gt: Record<string, GT>, parts: Record<string, Part>, lemmaId: string): PresentNode[] {
  const out: N[] = [];
  const root = strip(page.root ?? '').replace(/\s+/g, '');
  const props: Array<{ id: string; ar?: string }> = page.lemmaProps ?? [];
  const meanings: Any[] = page.meanings ?? [];
  const tables: Any[] = page.tables ?? [];
  const isVerbOf = (t: Any) => { const v = (t.table?.[0] ?? []).find((c: Any) => c?.label && SEAT_OF(c.label) === 'past')?.value; return v && bareAr(v) === bareAr(page.lemma ?? ''); };

  // the head: the word, its count, its facts as GT pills (root a link), its gloss as the plain takeaway
  const head = new N(0, 'page', '200-LEM', { en: null, ar: null }, null);
  const pills: Any[] = [];
  if (root) pills.push({ ...{ ar: root, label: 'root' }, color: '#F2B233', link: head.link({ t: 'root', base: 'app', path: `reader/qr/reader/root/${root}`, label: root }) });
  for (const p of props) { if (p.id.startsWith('GT:jumud')) continue; const g = gtLabel(gt[p.id], strip(p.ar)); if (g) pills.push(g); }
  const headJson = { title: strip(page.lemma), titleAr: strip(page.lemma), kicker: 'Word', kickerAr: 'اللفظة',
    badge: page.count ? `${page.count}× in the Qurʾān` : null, pills, takeaway: strip(page.gloss) || null, root };
  out.push(head);

  const band = (key: string, layer: string) => {
    const p = parts[key]; if (!p) return null;
    const b = new N(1, 'band', layer, { en: p.en, ar: p.ar }, { type: 'band', data: { sub: p.sub ?? null, tone: p.tone ?? null } }, null, `part-${key}`);
    return b;
  };
  const push = (b: N | null, kids: N[]) => { if (b && kids.length) { out.push(b, ...kids); } };

  // I · The word: a hub of what it is, the grammar book's line on its form
  {
    const items = props.filter((p) => !p.id.startsWith('GT:jumud')).map((p) => ({ icon: gt[p.id]?.icon ?? 'tag.fill', en: gt[p.id]?.name_en ?? '', ar: gt[p.id]?.name_ar ?? strip(p.ar) }));
    const kids: N[] = [];
    if (items.length >= 3) kids.push(new N(2, 'block', '200-LEM', {}, { type: 'hub', data: { kind: 'hub', termAr: strip(page.lemma), term: strip(page.gloss ?? '').slice(0, 30), items } }));
    const wz = page.wazn;
    if (wz?.quote) {
      const books = String(wz.source?.book ?? '').split('+').map((x: string) => x.trim()).filter(Boolean).map((b: string) => page.bookTitles?.[b] ?? b.replace(/_/g, ' '));
      kids.push(new N(2, 'block', '200-LEM', {}, { type: 'quote', data: { ar: strip(wz.quote), cite: books.join(' · ') || null } }));
    }
    push(band('I', '200-LEM'), kids);
  }

  // II · Its family: per verb form — its paradigm, Lane's range for that form, how it is used
  {
    const kids: N[] = [];
    for (const t of tables) {
      const b = sarfBlock(t, page.familyUse ?? [], page.lemma ?? null);
      const sec = new N(2, 'section', '22-BAB', { en: b.meaning, ar: b.title }, { type: 'paradigm', data: { ...b, title: undefined, meaning: undefined,
        labels: { chant: gtLabel(gt['GT:form_tier:sarf_saghir'], 'الصرف الصغير'), verb: 'legend_verb', noun: 'legend_noun', absent: 'legend_absent' } } });
      // the cells' āyāt become the section's refs, pointed at by index
      for (const row of b.rows) for (const c of row as Any[]) if (c.q) c.q.links = c.q.refs.map((r: Any) => sec.link({ t: 'quran', base: r.base, path: r.path, label: r.label }));
      for (const row of b.rows) for (const c of row as Any[]) if (c.q) delete c.q.refs;
      kids.push(sec);
      const roman = String(t.id ?? '').split(':').pop();
      const lane = (page.laneForms ?? []).find((l: Any) => l.roman && l.roman === roman);
      if (lane?.senses?.length) {
        const n = new N(3, 'block', '010-SRC', { en: `Its range in Lane · Form ${roman}`, ar: 'نطاق المعنى عند لين' }, null);
        n.ui = { type: 'senses', data: { items: lane.senses.slice(0, 12).map((x: Any) => ({ label: x.label, ar: x.ar, en: x.en })),
          more: n.link({ t: 'lexicon', base: 'app', path: `reader/al/reader/entry/lane_lexicon/${root}`, label: 'Lane' }) } };
        kids.push(n);
      }
      const u = usage(t, isVerbOf(t) ? meanings : [], page.constructions ?? []);
      if (u.past && (u.rows.length || u.alone)) {
        const n = new N(3, 'block', '20-GOV', { en: 'With and without prepositions', ar: 'التعدية وحروف الجر' }, null);
        n.ui = { type: 'usage', data: { verb: u.past, meaning: u.meaning, alone: u.alone,
          rows: u.rows.map((r) => ({ p: r.p, meaning: r.meaning, kind: r.kind, n: r.n, quote: r.quote, link: r.ref ? n.link(quranRef(r.ref)) : null })) } };
        kids.push(n);
      }
    }
    push(band('II', '22-BAB'), kids);
  }

  // III · Its meaning: how it moves; a noun's own range in Lane; its senses in the books
  {
    const kids: N[] = [];
    const steps: string[] = (page.arcSteps ?? []).map((s: Any) => strip(typeof s === 'string' ? s : s.en ?? s.label ?? '')).filter(Boolean);
    if (steps.length >= 3 && steps.length <= 5) kids.push(new N(2, 'block', '17-ARC', { en: 'How the meaning moves', ar: 'مسار المعنى' },
      { type: 'chevrons', data: { kind: 'chevrons', items: steps.map((s, i) => ({ icon: i === steps.length - 1 ? 'flag.checkered' : 'arrow.right.circle', en: s.length > 44 ? `${s.slice(0, 43)}…` : s })) } }));
    if (!tables.some(isVerbOf)) {
      const ln = (page.laneForms ?? []).find((l: Any) => !l.form && strip(l.head).split(/\s+/).some((h: string) => bareAr(h) === bareAr(page.lemma ?? '')));
      if (ln?.senses?.length) {
        const n = new N(2, 'block', '010-SRC', { en: 'Its range in Lane', ar: 'نطاق المعنى عند لين' }, null);
        n.ui = { type: 'senses', data: { items: ln.senses.slice(0, 12).map((x: Any) => ({ label: x.label, ar: x.ar, en: x.en })),
          more: n.link({ t: 'lexicon', base: 'app', path: `reader/al/reader/entry/lane_lexicon/${root}`, label: 'Lane' }) } };
        kids.push(n);
      }
    }
    const senses: Any[] = (page.ranges ?? []).flatMap((r: Any) => r.senses ?? []);
    if (senses.length) kids.push(new N(2, 'block', '14-SENSE', { en: 'In the books', ar: 'في المعاجم' },
      { type: 'senses', data: { items: senses.slice(0, 12).map((s: Any, i: number) => ({ label: String(i + 1), ar: strip(s.ar) || null, en: strip(s.en) })) } }));
    push(band('III', '14-SENSE'), kids);
  }

  // IV · How it is used: its constructions, each what it does, with its āyah
  {
    const kids: N[] = [];
    for (const c of page.constructions ?? []) {
      const n = new N(2, 'block', '20-GOV', { en: strip(c.construction), ar: null }, null);
      const ref = strip(c.quote ?? '').match(/(\d+:\d+)\s*$/)?.[1];
      n.ui = { type: 'construction', data: { n: c.count ?? null, line: strip(c.line) || null, lineAr: strip(c.lineAr) || null, note: strip(c.note) || null,
        quote: c.quote ? strip(c.quote).replace(/\s*\d+:\d+\s*$/, '') : null, quoteEn: strip(c.quoteEn) || null, link: ref ? n.link(quranRef(ref)) : null } };
      kids.push(n);
    }
    push(band('IV', '20-GOV'), kids);
  }

  // V · In the Qurʾān: its meanings, each with how often and where
  {
    const kids: N[] = [];
    if (meanings.length) {
      const n = new N(2, 'block', '14-SENSE', { en: 'Its meanings in the Qurʾān', ar: 'معانيه في القرآن' }, null);
      n.ui = { type: 'meanings', data: { items: meanings.map((m: Any) => ({ en: strip(m.en), ar: strip(m.ar) || null, n: m.n ?? null,
        links: (m.ayat ?? []).slice(0, 6).map((r: string) => n.link(quranRef(r))) })) } };
      kids.push(n);
    }
    push(band('V', '40-LINK'), kids);
  }

  // VI · Around it: near words and opposites
  {
    const kids: N[] = [];
    for (const nr of page.near ?? []) {
      const rows = (nr.members ?? []).slice(0, 8).map((m: Any) => ({ ar: strip(m.ar), en: strip(m.en) }));
      if (rows.length) kids.push(new N(2, 'block', '80-KIN', { en: 'Near in meaning', ar: strip(nr.titleAr ?? nr.title) || null }, { type: 'pairs', data: { items: rows } }));
    }
    const ops: Any[] = page.opposites ?? [];
    if (ops.length) kids.push(new N(2, 'block', '30-KIN', { en: 'Opposites', ar: 'الأضداد' }, { type: 'pairs', data: { items: ops.map((o: Any) => ({ ar: strip(o.ar), en: strip(o.en) })) } }));
    push(band('VI', '80-KIN'), kids);
  }

  // the tree: ids, parents, order
  const pageId = lemmaPageId(lemmaId);
  const stack: Array<{ depth: number; id: string }> = [];
  return out.map((n, seq) => {
    const id = seq === 0 ? pageId : `${pageId}:${seq}`;
    while (stack.length && stack[stack.length - 1].depth >= n.depth) stack.pop();
    const parent = stack.length ? stack[stack.length - 1].id : (seq === 0 ? null : pageId);
    stack.push({ depth: n.depth, id });
    return { id, parent_id: seq === 0 ? null : parent, page_id: pageId, seq, depth: n.depth, kind: n.kind as PresentNode['kind'],
      scope: 'lemma' as const, root_norm: root, lemma_id: lemmaId, sub_code: n.layer, title_en: n.title.en ?? null, title_ar: n.title.ar ?? null,
      icon: n.icon, anchor: n.anchor, body_md: '', head_json: seq === 0 ? JSON.stringify(headJson) : null,
      refs_json: JSON.stringify(n.refs), ui_json: n.ui ? JSON.stringify(n.ui) : null };
  });
}
