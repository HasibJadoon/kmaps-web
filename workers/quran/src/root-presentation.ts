// A root's page as a PRESENTATION (owner, 2026-12-02: "fix the Root Synthesis view — infographics, tables, images;
// cleanly present the root-layer data, not information slop; narrative nodes; better grouping and headings").
//
// A root page is drawn from an ordered list of narrative NODES in six fixed parts, so every root reads alike:
//   top · I The Picture · II How It Grew · III The Family · IV In the Qurʾān · V Around It · VI Seen Whole
// The nodes come from the root's authored presentation in CM (cm_documents doc_type 'root_presentation', one
// cm_blocks row a node — seeded by kmaps-resources scripts/series/root_presentation.py); a root without one gets the
// same six parts built here from its mined data (fallbackNodes). A node only says HOW to show a layer: a node that
// carries no data of its own (dictionaries, words, aṣl, expressions, doors) is filled from the page's data here, so
// the layers stay in AL/QR and are never copied into the presentation.

type Any = Record<string, any>;

export type PartKey = 'top' | 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';
export type RootNode = {
  kind: string; part: PartKey; title?: string | null; icon?: string | null; text?: string | null;
  image?: { url: string; alt?: string | null } | null; graphic?: Any | null;
  /** the node's narration, voiced (SILMA Arabic + Kokoro English, joined) — played from the reader's audio row */
  audio?: { url: string; label?: string | null } | null;
  table?: { head: string[]; rows: string[][] } | null;
  quotes?: Array<{ ar?: string | null; en?: string | null; cite?: string | null; url?: string | null }> | null;
  ayah?: { ref: string; ar?: string | null; en?: string | null } | null;
  tiles?: Array<{ label: string; sub?: string | null; url: string }> | null;
  doors?: Array<{ label: string; sub?: string | null; url: string }> | null;
};
/** The root's published reads (CM GET /cm/roots/:uid/presentation): its presentation nodes, essay, deck, pictures. */
export type RootPresentation = {
  nodes: RootNode[]; parts?: Partial<Record<PartKey, { en: string; ar: string; sub?: string; icon?: string }>> | null;
  essay: { slug: string; title: string } | null; deck: { slug: string; title: string; slides: number } | null;
  images: Array<{ alt: string; url: string }>;
};
/** The root's Root Stories episodes (Studio, SER:bh-roots): number, title, and a film when delivered. */
export type RootEpisode = { id: string; no: number | null; title: string | null; url?: string | null };
type Book = { slug: string; title: string; key: string; author?: string | null; death?: number | null };

/// The six parts' default headings; a presentation may name its own (meta.parts).
export const PARTS: Record<Exclude<PartKey, 'top'>, { en: string; ar: string; sub: string; icon: string }> = {
  I: { en: 'The Picture', ar: 'الصورة', sub: 'What the three letters mean, in every book', icon: 'eye' },
  II: { en: 'How It Grew', ar: 'نموّ المعنى', sub: 'From the first picture to every sense', icon: 'stairs' },
  III: { en: 'The Family', ar: 'الأسرة', sub: 'Every form and word, by real usage', icon: 'square.grid.3x3.fill' },
  IV: { en: 'In the Qurʾān', ar: 'في القرآن', sub: 'Where it stands, and what the mufassirūn say', icon: 'book.fill' },
  V: { en: 'Around It', ar: 'ما حوله', sub: 'Its neighbours, its opposite, its debates', icon: 'circle.grid.cross' },
  VI: { en: 'Seen Whole', ar: 'الصورة كاملة', sub: 'The root in one view', icon: 'sparkles' },
};
const ORDER: PartKey[] = ['top', 'I', 'II', 'III', 'IV', 'V', 'VI'];

const strip = (s: unknown): string =>
  typeof s === 'string' ? s.replace(/[‎‏⁦-⁩]/g, '').replace(/\s*\n+\s*/g, ' ').trim() : '';
const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const cell = (s: unknown) => strip(String(s ?? '')).replace(/\|/g, '/');
const quranUrl = (ref: string) => `com.kmaps.app://quran/${ref.replace(':', '/')}`;
const lexUrl = (src: Any) => `com.kmaps.app://lexicon/reader/${encodeURIComponent(src.source)}/${encodeURIComponent(src.root)}`;

/// Item counts each infographic kind is drawn with (kmaps-ios KMAPSSlides InfoGraphics); a graphic outside them is dropped.
const FITS: Record<string, [number, number]> = { timeline: [3, 7], hub: [3, 8], chevrons: [3, 5], steps: [3, 5], petals: [2, 4],
  tabs: [3, 5], badges: [2, 4], fan: [2, 4], pyramid: [3, 6], triangle: [3, 3], summary: [4, 6] };
export function fits(g: Any | null | undefined): boolean {
  if (!g || typeof g.kind !== 'string') return false;
  if (g.kind === 'compare') return !!g.left && !!g.right;
  const r = FITS[g.kind];
  return !r || (Array.isArray(g.items) && g.items.length >= r[0] && g.items.length <= r[1]);
}

/// One node as reader markdown: its sub-heading, picture, line, graphic, table, quotes, āyah card, tiles and doors.
export function nodeMd(n: RootNode): string[] {
  const out: string[] = [];
  if (n.title) out.push(`### ${n.icon ? `:${n.icon}: ` : ''}${strip(n.title)}`);
  if (n.audio?.url) out.push(`::audio[${strip(n.audio.label ?? '') || 'Listen'}](${n.audio.url})`);
  if (n.image?.url) out.push(`::image[${strip(n.image.alt ?? '')}](${n.image.url})`);
  if (n.text) out.push(n.text.trim());
  if (n.ayah?.ref && n.ayah.ar) out.push(`> ﴿${strip(n.ayah.ar)}﴾\n> ${strip(n.ayah.en ?? '')} [(${n.ayah.ref})](${quranUrl(n.ayah.ref)})`);
  for (const q of n.quotes ?? []) {
    const lines = [q.ar && `> ${strip(q.ar)}`, q.en && `> *${strip(q.en)}*`,
                   q.cite && `> **${q.url ? `[${strip(q.cite)}](${q.url})` : strip(q.cite)}**`].filter(Boolean);
    if (lines.length) out.push(lines.join('\n'));
  }
  if (fits(n.graphic)) out.push('```graphic\n' + JSON.stringify(n.graphic) + '\n```');
  if (n.table?.head?.length && n.table.rows?.length) {
    out.push([`| ${n.table.head.map(cell).join(' | ')} |`, `|${n.table.head.map(() => '---').join('|')}|`,
              ...n.table.rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n'));
  }
  for (const t of n.tiles ?? []) out.push(`::word[${strip(t.label)}${t.sub ? ` | ${strip(t.sub)}` : ''}](${t.url})`);
  for (const d of n.doors ?? []) out.push(`::door[${strip(d.label)}${d.sub ? ` | ${strip(d.sub)}` : ''}](${d.url})`);
  return out;
}

// ---- the data-filled nodes: built from the page's mined layers, used both to fill an authored node and as fallback ----

function doorsOf(pres: RootPresentation | null, episodes: RootEpisode[]) {
  const ds: Array<{ label: string; sub?: string | null; url: string }> = [];
  if (pres?.deck) ds.push({ label: 'Slide view', sub: `${strip(pres.deck.title)} · ${pres.deck.slides} slides`, url: `com.kmaps.app://deck/${encodeURIComponent(pres.deck.slug)}` });
  if (pres?.essay) ds.push({ label: 'The full story', sub: strip(pres.essay.title), url: `com.kmaps.app://essay/${encodeURIComponent(pres.essay.slug)}` });
  for (const e of episodes) {
    if (!e.url) continue;
    ds.push({ label: `Root Stories${e.no != null ? ` #${e.no}` : ''}`, sub: strip(e.title ?? ''), url: e.url });
  }
  return ds;
}

function aslNodes(page: Any): RootNode[] {
  const asl = page.asl;
  const rows: Any[] = [asl?.primary, ...(asl?.books ?? [])].filter(Boolean);
  if (!rows.length) return [];
  const timeline = { kind: 'timeline', items: rows.slice(0, 7).map((r) => ({
    label: [strip(r.source?.book ?? ''), r.deathHijri ? `d. ${r.deathHijri}` : ''].filter(Boolean).join(' · ') || '—',
    icon: r === asl?.primary ? 'star.fill' : 'book.closed', ar: short(strip(r.ar ?? ''), 44), en: short(strip(r.en ?? ''), 64),
    ...(r === asl?.primary ? { focus: true } : {}) })) };
  const p = asl?.primary ?? rows[0];
  return [
    { kind: 'asl', part: 'I', title: `Its first meaning · ${rows.length} books`, icon: 'lightbulb', graphic: fits(timeline) ? timeline : null },
    { kind: 'asl-quote', part: 'I', quotes: [{ ar: p.ar, en: p.en, cite: p.source ? `${p.source.book}${p.source.page ? ` ${p.source.page}` : ''}` : null,
                                                url: p.source ? lexUrl(p.source) : null }] },
  ];
}

function dictionariesNode(books: Book[]): RootNode | null {
  if (!books.length) return null;
  return { kind: 'dictionaries', part: 'I', title: `In every dictionary · ${books.length}`, icon: 'books.vertical',
           tiles: books.map((d) => ({ label: d.title, sub: d.death ? `ت ${d.death}هـ` : null,
                                      url: `com.kmaps.app://reader/al/reader/entry/${encodeURIComponent(d.slug)}/${encodeURIComponent(d.key)}` })) };
}

function growthNodes(page: Any): RootNode[] {
  const out: RootNode[] = [];
  const stages: Any[] = page.stages ?? [];
  if (stages.length >= 3) {
    const items = stages.map((s) => ({ icon: 'arrow.up.right', ar: short(strip(s.ar ?? ''), 34), en: short(strip(s.en ?? ''), 54) }));
    const g = items.length <= 5 ? { kind: 'steps', items } : items.length <= 7 ? { kind: 'timeline', items: items.map((x, i) => ({ ...x, label: String(i + 1) })) } : null;
    out.push({ kind: 'growth', part: 'II', title: 'How the meaning grew', icon: 'stairs', graphic: g,
               text: g ? null : stages.map((s, i) => `${i + 1}. **${strip(s.en ?? '')}**${s.ar ? ` — ${strip(s.ar)}` : ''}`).join('\n') });
  }
  for (const l of (page.layers ?? []).filter((x: Any) => (x.steps?.length ?? 0) >= 3).slice(0, 2)) {
    const items = l.steps.slice(0, 5).map((s: Any, i: number, all: Any[]) => ({ icon: i === all.length - 1 ? 'flag.checkered' : 'arrow.right.circle',
      en: short(strip(s.en ?? s.glossEn ?? ''), 44), ar: s.ar ? short(strip(s.ar), 30) : undefined }));
    out.push({ kind: 'arc', part: 'II', title: strip(l.title) || 'A path of meaning', icon: 'arrow.right.circle', graphic: { kind: 'chevrons', items } });
  }
  return out;
}

function familyNodes(page: Any): RootNode[] {
  const out: RootNode[] = [];
  for (const f of page.families ?? []) {
    const rows = (f.lines ?? []).map((l: Any) => [l.form ? `Form ${strip(l.form)}` : '—', strip(l.line), strip(l.meaning),
                                                  l.inQuran != null ? `${l.inQuran}×` : '—']);
    if (rows.length) out.push({ kind: 'grid', part: 'III', title: 'The forms it takes', icon: 'square.grid.3x3.fill',
                                text: f.gloss ? strip(f.gloss) : null, table: { head: ['form', 'word', 'meaning', 'in the Qurʾān'], rows } });
  }
  return out;
}

function wordsNodes(page: Any): RootNode[] {
  const ls: Any[] = page.lemmas ?? [];
  if (!ls.length) return [];
  const top = [...ls].filter((l) => (l.count ?? 0) > 0).sort((a, b) => b.count - a.count).slice(0, 8);
  const hub = { kind: 'hub', termAr: strip(page.root), term: `${page.count ?? ''}× in the Qurʾān`,
                items: top.map((l) => ({ icon: 'character.book.closed', ar: strip(l.lemma), en: `${l.count}×` })) };
  const inQ = ls.filter((l) => (l.count ?? 0) > 0);
  const table = inQ.length ? { head: ['word', 'form', 'pattern', 'in the Qurʾān'],
    rows: inQ.slice(0, 8).map((l) => [`[${strip(l.lemma)}](com.kmaps.app://reader/qr/reader/lemma/${encodeURIComponent(l.id)})`,
                                      strip(l.form) || '—', strip(l.pattern) || '—', `${l.count}×`]) } : null;
  return [{ kind: 'words', part: 'III', title: `All its words · ${ls.length}`, icon: 'character.book.closed', graphic: fits(hub) ? hub : null, table,
            tiles: ls.map((l) => ({ label: strip(l.lemma), sub: [l.count ? `${l.count}×` : null, strip(l.form) || null].filter(Boolean).join(' · ') || null,
                                    url: `com.kmaps.app://reader/qr/reader/lemma/${encodeURIComponent(l.id)}` })) }];
}

function aroundNodes(page: Any): RootNode[] {
  const out: RootNode[] = [];
  const ops: Any[] = page.opposites ?? [];
  if (ops.length) {
    const o = ops[0];
    out.push({ kind: 'pair', part: 'V', title: 'Its opposite', icon: 'arrow.left.arrow.right',
               graphic: { kind: 'compare', term: 'vs', left: { label: strip(page.core?.en ?? page.root), labelAr: strip(page.root), items: [{ icon: 'arrow.up', en: short(strip(page.core?.en ?? ''), 40) || strip(page.root) }] },
                          right: { label: strip(o.en), labelAr: strip(o.ar), items: [{ icon: 'arrow.down', en: short(strip(o.note ?? o.en ?? ''), 40) }] } },
               text: ops.map((x) => `**${strip(x.ar)}** — ${strip(x.en)}`).join(' · ') });
  }
  for (const n of page.nearOverview ?? []) {
    const rows = (n.members ?? []).slice(0, 8).map((m: Any) => [strip(m.ar), strip(m.en)]);
    if (rows.length) out.push({ kind: 'near', part: 'V', title: `Near in meaning · ${strip(n.titleAr ?? n.title)}`, icon: 'circle.grid.cross',
                                table: { head: ['word', 'what it says'], rows } });
  }
  return out;
}

/// A root with no authored presentation: the same six parts, from its data.
export function fallbackNodes(page: Any, books: Book[]): RootNode[] {
  const nodes: RootNode[] = [];
  const pic = page.picture;
  const aslLine = [page.asl?.primary?.ar, page.asl?.primary?.en].map(strip);
  const lede = [pic?.en, pic?.ar].map(strip).filter((x) => x && !aslLine.includes(x));
  if (page.core?.headline || lede.length) nodes.push({ kind: 'lede', part: 'top', text: [strip(page.core?.headline), ...lede].filter(Boolean).join('\n\n') });
  nodes.push(...aslNodes(page));
  const dict = dictionariesNode(books); if (dict) nodes.push(dict);
  nodes.push(...growthNodes(page), ...familyNodes(page), ...wordsNodes(page));
  const preps: Any[] = page.preps ?? [];
  if (preps.length) nodes.push({ kind: 'preps', part: 'III', title: 'With prepositions', icon: 'arrow.triangle.branch',
    table: { head: ['use', 'meaning'], rows: preps.slice(0, 8).map((p) => [strip(p.usage ?? p.prep), strip(p.meaning)]) } });
  for (const c of (page.constructions ?? []).slice(0, 4)) {
    nodes.push({ kind: 'use', part: 'IV', title: `${strip(c.construction)}${c.count != null ? ` · ${c.count}×` : ''}`, icon: 'text.word.spacing',
                 text: [strip(c.line), strip(c.lineAr), strip(c.note)].filter(Boolean).join('\n\n') || null,
                 quotes: c.quote ? [{ ar: c.quote, en: c.quoteEn ?? null }] : null });
  }
  if (page.expressions?.length) nodes.push({ kind: 'expressions', part: 'IV', title: 'Its expressions', icon: 'quote.bubble' });
  nodes.push(...aroundNodes(page));
  return nodes;
}

/// An authored node that names a data layer but carries none of it, filled from the page.
function filled(n: RootNode, page: Any, books: Book[]): RootNode[] {
  const empty = !n.graphic && !n.table && !n.tiles?.length && !n.quotes?.length;
  if (!empty) return [n];
  const keep = (xs: RootNode[]) => xs.map((x, i) => (i === 0 ? { ...x, part: n.part, title: n.title ?? x.title, text: n.text ?? x.text } : { ...x, part: n.part }));
  switch (n.kind) {
    case 'asl': return keep(aslNodes(page));
    case 'dictionaries': { const d = dictionariesNode(books); return d ? keep([d]) : []; }
    case 'growth': return keep(growthNodes(page));
    case 'words': return keep(wordsNodes(page));
    case 'grid': { const f = familyNodes(page); return f.length ? keep(f) : [n]; }
    default: return [n];
  }
}

/// The whole page body: the parts in order, each a numbered band with its subtitle, its picture at its opening.
export function presentationMd(page: Any, books: Book[], pres: RootPresentation | null, episodes: RootEpisode[],
                               expressionsMd: () => string | null): string {
  const authored = (pres?.nodes ?? []).length > 0;
  const nodes = authored ? pres!.nodes.flatMap((n) => filled(n, page, books)) : fallbackNodes(page, books);
  // pictures: the hero first, then one at the opening of each part that has none of its own
  const pics = [...(pres?.images ?? [])];
  const used = new Set(nodes.map((n) => n.image?.url).filter(Boolean));
  const free = pics.filter((p) => !used.has(p.url));
  const doors = doorsOf(pres, episodes);
  const md: string[] = [];
  const top = nodes.filter((n) => n.part === 'top');
  if (!top.some((n) => n.image) && free.length) { const p = free.shift()!; md.push(`::image[${p.alt}](${p.url})`); }
  for (const n of top) md.push(...nodeMd(n));
  if (doors.length) md.push(...nodeMd({ kind: 'doors', part: 'top', doors }));
  let k = 0;
  for (const part of ORDER.slice(1) as Exclude<PartKey, 'top'>[]) {
    const ns = nodes.filter((n) => n.part === part);
    const exprHere = part === 'IV' && ns.some((n) => n.kind === 'expressions');
    if (!ns.length) continue;
    k += 1;
    const h = { ...PARTS[part], ...(pres?.parts?.[part] ?? {}) };
    md.push(`## :${h.icon}: ${h.en} · ${h.ar} {#part-${k}}`, `*${h.sub}*`);
    if (!ns.some((n) => n.image) && free.length) { const p = free.shift()!; md.push(`::image[${p.alt}](${p.url})`); }
    for (const n of ns) {
      if (n.kind === 'expressions' && !n.table && !n.graphic) {
        if (n.title) md.push(`### ${n.icon ? `:${n.icon}: ` : ''}${strip(n.title)}`);
        if (n.text) md.push(n.text.trim());
        const block = exprHere ? expressionsMd() : null;
        if (block) md.push(block);
        continue;
      }
      md.push(...nodeMd(n));
    }
  }
  if (authored && doors.length) md.push(...nodeMd({ kind: 'doors', part: 'VI', doors }));
  return md.join('\n\n');
}
