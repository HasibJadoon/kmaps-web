// The build step for a word's page (owner, 2026-12-02: "everything from presentation nodes — the worker formats
// nothing; links with base and path; JSON for the formatted UI; all labels JSON; proper headings and grouping").
// It turns the composed word (its AL layers, Lane, the Qurʾān's use) into typed nodes: each node's ui_json is the
// finished piece ({type, data}), its links point by index into its refs ({t, base, path, label}). The seeder stores
// them; the reader draws them. Part titles, subtitles and tones are data (AL ar_ling_reg_present_key part:lemma:*).
import { sarfBlock, SEAT_OF, particle, bareAr, strip, type Seat } from './reader-lexicon';
import { senseWords } from './root-presentation';
import type { PresentNode } from './present-nodes';
import { lemmaPageId } from './present-nodes';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Ref = { t: string; base: string; path: string; label?: string };
export type GT = { id: string; name_ar?: string | null; name_en?: string | null; short_ar?: string | null; short_en?: string | null;
  definition_en?: string | null; badge_color?: string | null; icon?: string | null };
export type Part = { key: string; en: string; ar: string; sub?: string | null; tone?: string | null; order?: number | null };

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

/// One verb form's range of meaning as a table (owner, 2026-12-02: "meaning 1 – meaning 2 … range of meaning; if a
/// preposition changes the meaning; examples — ماضي + في → range of meaning"): one row for the verb alone and one for
/// each particle it takes; each row its meanings numbered and its examples (āyāt). The Qurʾān's meanings, the books'
/// prepositions and Lane's senses are merged, each under its particle, nothing twice.
function rangeRows(t: Any, verb: string, meanings: Any[], lane: Any | null, constructions: Any[]) {
  type Row = { p: string | null; kind: string | null; meanings: Array<{ en: string; ar: string | null; n: number | null; src: string | null }>; refs: string[] };
  const rows: Row[] = [];
  const rowOf = (p: string | null) => { let r = rows.find((x) => x.p === p); if (!r) { r = { p, kind: null, meanings: [], refs: [] }; rows.push(r); } return r; };
  const same = (a: string, b: string) => a.toLowerCase().replace(/[^a-z ]/g, '').trim() === b.toLowerCase().replace(/[^a-z ]/g, '').trim();
  const add = (r: Row, m: { en: string; ar: string | null; n: number | null; src: string | null }, refs: string[] = []) => {
    if (!m.en || r.meanings.some((x) => same(x.en, m.en))) return;
    r.meanings.push(m); for (const x of refs) if (!r.refs.includes(x)) r.refs.push(x);
  };
  const particleOfAr = (ar: string) => { const toks = strip(ar).split(':')[0].trim().split(/\s+/); return toks.length >= 2 ? particle(toks[1]) : null; };
  rowOf(null);
  // the Qurʾān's meanings: their particle from their Arabic gloss (كتب عليه: …)
  for (const m of meanings) {
    const r = rowOf(particleOfAr(m.ar ?? ''));
    add(r, { en: strip(m.en).split(' — ')[0], ar: strip(m.ar ?? '').split(':').slice(1).join(':').trim() || null, n: Number(m.n) || null, src: null }, (m.ayat ?? []).slice(0, 4));
  }
  // the books' prepositions: each its meaning, its kind of particle, its āyah
  for (const x of t.preps ?? []) {
    const p = particle(strip(x.prep ?? '')) ?? strip(x.prep ?? '');
    const r = rowOf(p || null);
    r.kind = strip(x.name) || r.kind;
    const ref = strip(x.quote ?? '').match(/(\d+:\d+)\s*$/)?.[1];
    add(r, { en: strip(x.meaning), ar: null, n: null, src: null }, ref ? [ref] : []);
  }
  // Lane's senses for this form: those with a particle in their Arabic go under it, the rest under the verb alone
  for (const sns of (lane?.senses ?? []).slice(0, 12)) {
    const toks = strip(sns.ar ?? '').split(/\s+/);
    const p = toks.slice(1).map((w: string) => particle(w)).find(Boolean) ?? null;
    add(rowOf(p), { en: strip(sns.en), ar: strip(sns.ar) || null, n: null, src: 'Lane' });
  }
  // a row's count: the constructions that name its particle
  const countOf = (p: string | null) => p ? constructions.filter((c) => { const m = strip(c.construction ?? '').match(/\(([^)]+)\)/); return m && particle(m[1]) === p; })
    .reduce((n, c) => n + (Number(c.count) || 0), 0) || null : null;
  return rows.filter((r) => r.meanings.length).map((r) => ({ use: r.p ? `${verb} + ${r.p}` : verb, p: r.p, kind: r.p ? r.kind : null,
    n: countOf(r.p), meanings: r.meanings.slice(0, 6), refs: r.refs.slice(0, 6) }));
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
  for (const p of props) { if (p.id.startsWith('GT:jumud') || p.id.startsWith('GT:form_family')) continue; const g = gtLabel(gt[p.id], strip(p.ar)); if (g) pills.push(g); }
  const headJson = { docId: `QR:LEMMA:${lemmaId}`, marks: { ref: `QRLEMMA:${lemmaId}`, domain: 'lexicon' },
    title: strip(page.lemma), titleAr: strip(page.lemma), kicker: 'Word', kickerAr: 'اللفظة',
    badge: page.count ? `${page.count}× in the Qurʾān` : null, pills, takeaway: (strip(page.gloss) || null) as string | null, root };
  out.push(head);

  const band = (key: string, layer: string) => {
    const p = parts[key]; if (!p) return null;
    const b = new N(1, 'band', layer, { en: p.en, ar: p.ar }, { type: 'band', data: { sub: p.sub ?? null, tone: p.tone ?? null } }, null, `part-${key}`);
    return b;
  };
  // each part's nodes are gathered, then placed in the order the data gives (part:lemma:*.order)
  const groups: Array<{ order: number; nodes: N[] }> = [];
  const push = (b: N | null, kids: N[]) => {
    if (!b || !kids.length) return;
    const key = (b.anchor ?? '').replace(/^part-/, '');
    groups.push({ order: parts[key]?.order ?? 99, nodes: [b, ...kids] });
  };
  const glance: Array<{ en: string; ar: string | null; p: string | null; n: number | null; src: string | null }> = [];
  const later: Array<{ en: string; ar: string | null; p: string | null; n: number | null; src: string | null }> = [];
  const short = (en: string) => strip(en).split(/ — |; /)[0].replace(/^(he|it|she|they)\s+/i, '').trim();
  const addGlance = (m: { en: string; ar?: string | null; p?: string | null; n?: number | null; src?: string | null }) => {
    const en = short(m.en); if (!en) return;
    const k = en.toLowerCase().replace(/[^a-z ]/g, '').trim();
    if (glance.some((g) => g.en.toLowerCase().replace(/[^a-z ]/g, '').trim() === k)) return;
    glance.push({ en: en.length > 46 ? `${en.slice(0, 45)}…` : en, ar: m.ar ?? null, p: m.p ?? null, n: m.n ?? null, src: m.src ?? null });
  };

  // the uses the Qurʾān builds the word into (its constructions): when it has them they ARE the meanings block — one row
  // each, its particle, count and āyah — and nothing below says them again
  const consP = (c: Any): string | null => {
    const s0 = strip(c.construction ?? ''); const m = s0.match(/\(([^)]+)\)/);
    if (m) return particle(m[1]) ?? strip(m[1]);
    const rest = s0.split('+').slice(1).map((x) => x.trim()).filter((x) => x && !/^مفعول/.test(x));
    return rest.length ? (particle(rest[rest.length - 1]) ?? rest.join(' ')) : null;
  };
  const cons: Any[] = page.constructions ?? [];
  const fanP = new Set(cons.map(consP).filter((x): x is string => !!x));

  // I · The word: a hub of what it is, the grammar book's line on its form
  {
    const items = props.filter((p) => !p.id.startsWith('GT:jumud') && !p.id.startsWith('GT:form_family')).map((p) => ({ icon: gt[p.id]?.icon ?? 'tag.fill', en: gt[p.id]?.name_en ?? '', ar: gt[p.id]?.name_ar ?? strip(p.ar) }));
    const kids: N[] = [];
    void items;   // what the word is: the head's pills say it (no second hub)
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
      const chips = (b.chips ?? []).filter((c: string) => !/متعد|لازم|تعدية/.test(strip(c)));
      const sec = new N(2, 'section', '22-BAB', { en: null, ar: tables.length > 1 ? b.title : null }, { type: 'paradigm', data: { ...b, chips, title: undefined, meaning: undefined,
        labels: { chant: gtLabel(gt['GT:form_tier:sarf_saghir'], 'الصرف الصغير'), verb: 'legend_verb', noun: 'legend_noun', absent: 'legend_absent' } } });
      // the cells' āyāt become the section's refs, pointed at by index
      for (const row of b.rows) for (const c of row as Any[]) if (c.q) c.q.links = c.q.refs.map((r: Any) => sec.link({ t: 'quran', base: r.base, path: r.path, label: r.label }));
      for (const row of b.rows) for (const c of row as Any[]) if (c.q) delete c.q.refs;
      kids.push(sec);
      const roman = String(t.id ?? '').split(':').pop();
      const lane = (page.laneForms ?? []).find((l: Any) => l.roman && l.roman === roman) ?? null;
      const verb = String((t.table?.[0] ?? []).find((c: Any) => c?.label && SEAT_OF(c.label) === 'past')?.value ?? '');
      const verbMeanings = isVerbOf(t) ? meanings : ((page.formVerbs ?? []).find((l: Any) => bareAr(l.lemma ?? '') === bareAr(verb))?.meanings ?? []);
      const rows = rangeRows(t, strip(verb), verbMeanings, lane, page.constructions ?? [])
        .map((r) => (isVerbOf(t) ? { ...r, meanings: r.meanings.filter((m) => m.n == null) } : r))   // the top block says the Qurʾān's
        .filter((r) => r.meanings.length && !(isVerbOf(t) && cons.length && r.p && fanP.has(r.p)));
      for (const r of rows) for (const m of r.meanings) later.push({ en: m.en, ar: m.ar, p: r.p, n: m.n, src: m.src });
      if (rows.length) {
        const n = new N(3, 'block', '14-SENSE', { en: 'Range of meaning', ar: 'نطاق المعنى' }, null);
        n.ui = { type: 'range', data: { rows: rows.map((r) => ({ use: r.use, p: r.p, kind: r.kind, n: r.n,
          meanings: r.meanings, links: r.refs.map((x) => n.link(quranRef(x))) })),
          more: lane ? n.link({ t: 'lexicon', base: 'app', path: `reader/al/reader/entry/lane_lexicon/${root}`, label: 'Lane' }) : null } };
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
    for (const c of (meanings.length ? [] : cons)) {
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
    // the Qurʾān's meanings are the top block's rows (owner: "use one only"): this part shows only what the top does not
    push(band('V', '40-LINK'), kids);
  }

  // VI · Around it: near words and opposites
  {
    const kids: N[] = [];
    for (const nr of page.near ?? []) {
      const rows = (nr.members ?? []).filter((m: Any) => bareAr(m.ar ?? '') !== bareAr(page.lemma ?? '')).slice(0, 8).map((m: Any) => ({ ar: strip(m.ar), en: strip(m.en) }));
      if (rows.length) kids.push(new N(2, 'block', '80-KIN', { en: 'Near in meaning', ar: strip(nr.titleAr ?? nr.title) || null }, { type: 'pairs', data: { items: rows } }));
    }
    const ops: Any[] = page.opposites ?? [];
    if (ops.length) kids.push(new N(2, 'block', '30-KIN', { en: 'Opposites', ar: 'الأضداد' }, { type: 'pairs', data: { items: ops.map((o: Any) => ({ ar: strip(o.ar), en: strip(o.en) })) } }));
    push(band('VI', '80-KIN'), kids);
  }

  // the meanings at a glance (owner: "the purpose is the meaning"): the Qurʾān's own meanings first (a noun's page),
  // then every shade gathered from the forms' range tables — each once
  // the Qurʾān's own meanings lead (each with the particle its gloss names), then the other shades the forms carry
  const verbMeanings0 = meanings;   // the word's own Qurʾān meanings, a verb's or a noun's
  for (const m of verbMeanings0) {
    const toks = strip(m.ar ?? '').split(':')[0].trim().split(/\s+/);
    addGlance({ en: m.en, ar: strip(m.ar ?? '').split(':').slice(1).join(':').trim() || null, n: Number(m.n) || null, p: toks.length >= 2 ? particle(toks[1]) : null });
  }
  // at the top, the Qurʾān's meanings only (owner, 2026-12-02: "all Qurʾānic meanings on the top"); the books' and
  // Lane's shades stay in the range tables — shown here only for a word the Qurʾān gives no meanings for
  if (!meanings.length) for (const m of later) addGlance(m);
  const ln0 = (page.laneForms ?? []).find((l: Any) => !l.form && strip(l.head).split(/\s+/).some((h: string) => bareAr(h) === bareAr(page.lemma ?? '')));
  // Lane fills the top only for a word the Qurʾān gives no meanings of its own
  if (!tables.length && !meanings.length) for (const x of (ln0?.senses ?? []).slice(0, 8)) addGlance({ en: x.en, src: 'Lane' });
  groups.sort((a, b) => a.order - b.order);
  // ONE meanings block, right under the heading (owner, 2026-12-02: "use one only — audit fully"): the word's general
  // sense (only what its Qurʾān meanings do not already say), then each Qurʾān meaning as a row — with the particle that
  // brings it and how often — every sense once; no second hub or list below
  const nrm = (x: string) => x.toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
  const said = glance.map((g) => nrm(g.en));
  // a sense is already said when a Qurʾān meaning is it, or begins with it ("to write" ⊂ "to write down …")
  const general = senseWords(strip(page.gloss)).filter((w) => { const k = nrm(w); return k && !said.some((x) => x === k || x.startsWith(`${k} `)); });
  const rows = glance.map((g) => ({ w: g.p ? `${strip(page.lemma)} ${g.p}` : strip(page.lemma), n: g.n, url: null, words: [g.en] }));
  if (cons.length && meanings.length) {
    // each use takes its plain meaning from the Qurʾān's meanings (same particle, in order); the use with no particle
    // of its own (an oath, an object) takes the next meaning with none
    const used = new Set<number>();
    const take = (p: string | null) => {
      let i = glance.findIndex((g, k) => !used.has(k) && g.p === p);
      if (i < 0) i = glance.findIndex((g, k) => !used.has(k) && g.p == null);
      if (i >= 0) used.add(i);
      return i >= 0 ? glance[i].en : null;
    };
    const fan = new N(2, 'block', '20-GOV', { en: 'Meanings', ar: 'المعاني' }, null);
    const frows = cons.map((c) => {
      const p = consP(c); const ref = strip(c.quote ?? '').match(/(\d+:\d+)\s*$/)?.[1];
      return { p: p ?? '', meaning: take(p && glance.some((g) => g.p === p) ? p : null) ?? (strip(c.line).split('→').pop() ?? '').trim(), kind: null, n: Number(c.count) || null,
        quote: c.quote ? strip(c.quote).replace(/\s*\d+:\d+\s*$/, '') : null, quoteEn: strip(c.quoteEn) || null, link: ref ? fan.link(quranRef(ref)) : null };
    });
    fan.ui = { type: 'usage', data: { verb: strip(page.lemma), meaning: general.length ? general.join(' · ') : null, alone: null, rows: frows } };
    out.push(fan);
    headJson.takeaway = null;
  } else if (general.length || rows.length) {
    out.push(new N(2, 'block', '14-SENSE', { en: 'Meanings', ar: 'المعاني' }, { type: 'gloss', data: { general, groups: rows } }));
    headJson.takeaway = null;
  }
  for (const g of groups) out.push(...g.nodes);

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
