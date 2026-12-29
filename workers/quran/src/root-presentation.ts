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
  /// a root's words as cards (word · pattern · class · times · short meaning), three a row — `::lemma[…](…)`
  lemmas?: Array<{ w: string; pattern?: string | null; cls?: string | null; n?: number | null; en?: string | null; url: string }> | null;
  doors?: Array<{ label: string; sub?: string | null; url: string }> | null;
  /// rows: a lead line, then each row its handle and its words (```gloss)
  gloss?: { general: string[]; groups: Array<{ w: string; n: number | null; url: string | null; words: string[]; detail?: Any }> } | null;
  /// the root's first meanings as one row of tiles (```tiles)
  meaningTiles?: Array<{ ar: string | null; en: string; n: number; star: boolean; details: Any[] }> | null;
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
  // headings a Qurʾān student would use (owner, 2026-12-02: "from the reader's side, not technical"): plain words, no
  // subtitle under them
  I: { en: 'Where the meaning starts', ar: 'أصل المعنى', sub: '', icon: 'eye' },
  II: { en: 'How the meaning grew', ar: 'نموّ المعنى', sub: '', icon: 'stairs' },
  III: { en: 'Its words', ar: 'كلماته', sub: '', icon: 'square.grid.3x3.fill' },
  IV: { en: 'In the Qurʾān', ar: 'في القرآن', sub: '', icon: 'book.fill' },
  V: { en: 'Words around it', ar: 'ما حوله', sub: '', icon: 'circle.grid.cross' },
  VI: { en: 'Remember it', ar: 'للحفظ', sub: '', icon: 'sparkles' },
};
const ORDER: PartKey[] = ['top', 'I', 'II', 'III', 'IV', 'V', 'VI'];

const strip = (s: unknown): string =>
  typeof s === 'string' ? s.replace(/[‎‏⁦-⁩]/g, '').replace(/\s*\n+\s*/g, ' ').trim() : '';
const short = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
/// A graphic's label at its shortest (owner, 2026-12-02: "meaning shortest"): the first phrase, cut on a whole word.
export const brief = (x: unknown, n: number) => {
  const f = strip(x).split(/ — |; |, |: /)[0].trim();
  return f.length > n ? `${f.slice(0, n).replace(/\s+\S*$/, '')}…` : f;
};
/// Arabic shown whole or not at all (owner, 2026-12-02: a quote cut mid-word looked broken).
const whole = (s: unknown, n: number) => { const x = strip(s); return x && x.length <= n ? x : undefined; };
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

/// A usage note as plain words: no transliteration in brackets, no shouted capitals, the first clause only.
export function plainMeaning(x: unknown): string {
  let s = strip(x).replace(/\s*\([^)]*(?:[āīūḥṣḍṭẓʿʾ]|[a-z]-[a-z])[^)]*\)/g, '').replace(/\b([A-Z]{2,})\b/g, (w) => w.toLowerCase());
  s = s.split(/(?<=[a-z)])\.\s/)[0].replace(/[.;:,]+$/, '').trim();
  return s.length > 90 ? `${s.slice(0, s.lastIndexOf(' ', 88))}…` : s;
}

/// A construction as a reader says it: the word and its particle, no grammar labels — «كَتَبَ (على) + مفعول» → «كَتَبَ على».
export function plainUse(c: unknown): string {
  return strip(c).replace(/\(([^)]+)\)/g, ' $1').replace(/\s*\+\s*(مفعول(\s*به)?|جوابُ?\s*قَسَم)/g, '').replace(/\s*\+\s*/g, ' ').replace(/\s+/g, ' ').trim();
}

/// One node as reader markdown: its sub-heading, picture, line, graphic, table, quotes, āyah card, tiles and doors.
export function nodeMd(n: RootNode): string[] {
  const out: string[] = [];
  // a plain sub-heading with its line under it, as a document's — no icon circle
  if (n.title) out.push(`### ${strip(n.title)}`);
  // audio is not drawn in the body: the page's voice plays from the header icon (owner, 2026-12-02)
  if (n.image?.url) out.push(`::image[${strip(n.image.alt ?? '')}](${n.image.url})`);
  if (n.text) out.push(n.text.trim());
  if (n.ayah?.ref && n.ayah.ar) out.push(`> ﴿${strip(n.ayah.ar)}﴾\n> ${strip(n.ayah.en ?? '')} [(${n.ayah.ref})](${quranUrl(n.ayah.ref)})`);
  // each voice its own block (owner, 2026-12-02: "make line new concept"): who says it and what it means on a plain
  // line, then their Arabic alone in a panel — never merged into the āyah's panel or the next scholar's
  for (const q of n.quotes ?? []) {
    const who = q.cite ? `**${q.url ? `[${strip(q.cite)}](${q.url})` : strip(q.cite)}**` : '';
    const lead = [who, q.en ? strip(q.en) : ''].filter(Boolean).join(' — ');
    if (lead) out.push(lead);
    if (q.ar) out.push(`> ${strip(q.ar)}`);
  }
  if (n.gloss?.groups?.length) out.push('```gloss\n' + JSON.stringify(n.gloss) + '\n```');
  if (n.meaningTiles?.length) out.push('```tiles\n' + JSON.stringify({ items: n.meaningTiles }) + '\n```');
  if (fits(n.graphic)) out.push('```graphic\n' + JSON.stringify(n.graphic) + '\n```');
  if (n.table?.head?.length && n.table.rows?.length) {
    out.push([`| ${n.table.head.map(cell).join(' | ')} |`, `|${n.table.head.map(() => '---').join('|')}|`,
              ...n.table.rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n'));
  }
  const f = (x: unknown) => strip(x).replace(/\|/g, '/');
  for (const c of n.lemmas ?? []) out.push(`::lemma[${[f(c.w), f(c.pattern) || '—', f(c.cls) || '—', c.n ?? '—', f(c.en) || '—'].join(' | ')}](${c.url})`);
  for (const t of n.tiles ?? []) out.push(`::word[${strip(t.label)}${t.sub ? ` | ${strip(t.sub)}` : ''}](${t.url})`);
  for (const d of n.doors ?? []) out.push(`::door[${strip(d.label)}${d.sub ? ` | ${strip(d.sub)}` : ''}](${d.url})`);
  return out;
}

// ---- the data-filled nodes: built from the page's mined layers, used both to fill an authored node and as fallback ----

/// The root's other reads, as small tiles at the page's end (owner, 2026-12-02: "end, short cards, small grid style, not
/// rows"): short plain captions only — no mixed Arabic in a caption, so a line never reorders.
function linksOf(pres: RootPresentation | null, episodes: RootEpisode[]) {
  const ts: Array<{ label: string; sub?: string | null; url: string }> = [];
  if (pres?.deck) ts.push({ label: 'Slides', sub: `${pres.deck.slides} slides`, url: `com.kmaps.app://deck/${encodeURIComponent(pres.deck.slug)}` });
  if (pres?.essay) ts.push({ label: 'Full story', sub: 'read', url: `com.kmaps.app://essay/${encodeURIComponent(pres.essay.slug)}` });
  for (const e of episodes) {
    if (!e.url) continue;
    ts.push({ label: 'Root Stories', sub: e.no != null ? `#${e.no}` : 'episode', url: e.url });
  }
  return ts;
}

function aslNodes(page: Any): RootNode[] {
  const asl = page.asl;
  const rows: Any[] = [asl?.primary, ...(asl?.books ?? [])].filter(Boolean);
  if (!rows.length) return [];
  // the Core Picture: the agreed first meaning, then each author and what he gives (owner, 2026-12-02: "author → presents")
  const byAge = [...rows].sort((a, b) => (a.deathHijri ?? 9999) - (b.deathHijri ?? 9999));
  return [{ kind: 'asl', part: 'I', title: null, icon: 'lightbulb',
            gloss: { general: [],
                     groups: byAge.map((r) => ({ w: strip(r.who ?? r.source?.author ?? r.source?.book ?? ''), n: null, url: r.source ? lexUrl(r.source) : null, words: [strip(r.en)] }))
                       .filter((g) => g.w && g.words[0]) } }];
}

function dictionariesNode(books: Book[]): RootNode | null {
  if (!books.length) return null;
  return { kind: 'dictionaries', part: 'I', title: 'Read it in the dictionaries', icon: 'books.vertical',
           tiles: books.map((d) => ({ label: d.title, sub: d.death ? `ت ${d.death}هـ` : null,
                                      url: `com.kmaps.app://reader/al/reader/entry/${encodeURIComponent(d.slug)}/${encodeURIComponent(d.key)}` })) };
}

function growthNodes(page: Any): RootNode[] {
  const out: RootNode[] = [];
  const stages: Any[] = page.stages ?? [];
  if (stages.length >= 3) {
    const items = stages.map((s) => ({ icon: 'arrow.up.right', ar: short(strip(s.ar ?? ''), 34), en: short(strip(s.en ?? ''), 54) }));
    const g = items.length <= 5 ? { kind: 'steps', items } : items.length <= 7 ? { kind: 'timeline', items: items.map((x, i) => ({ ...x, label: String(i + 1) })) } : null;
    out.push({ kind: 'growth', part: 'II', title: 'Step by step', icon: 'stairs', graphic: g,
               text: g ? null : stages.map((s, i) => `${i + 1}. **${strip(s.en ?? '')}**${s.ar ? ` — ${strip(s.ar)}` : ''}`).join('\n') });
  }
  for (const l of (stages.length >= 3 ? [] : (page.layers ?? []).filter((x: Any) => (x.steps?.length ?? 0) >= 3).slice(0, 2))) {
    const items = l.steps.slice(0, 5).map((s: Any, i: number, all: Any[]) => ({ icon: i === all.length - 1 ? 'flag.checkered' : 'arrow.right.circle',
      en: short(strip(s.en ?? s.glossEn ?? ''), 44), ar: s.ar ? short(strip(s.ar), 30) : undefined }));
    out.push({ kind: 'arc', part: 'II', title: strip(l.title) || 'A path of meaning', icon: 'arrow.right.circle', graphic: { kind: 'chevrons', items } });
  }
  return out;
}

export function familyNodes(page: Any): RootNode[] {   // no longer drawn on the page (word cards carry the ṣarf line)
  const out: RootNode[] = [];
  for (const f of page.families ?? []) {
    const rows = (f.lines ?? []).map((l: Any) => [l.form ? `Form ${strip(l.form)}` : '—', strip(l.line), strip(l.meaning),
                                                  l.inQuran != null ? `${l.inQuran}×` : '—']);
    if (rows.length) out.push({ kind: 'grid', part: 'III', title: 'Its verb forms', icon: 'square.grid.3x3.fill',
                                text: f.gloss ? strip(f.gloss) : null, table: { head: ['form', 'word', 'meaning', 'in the Qurʾān'], rows } });
  }
  return out;
}

export function wordsNodes(page: Any): RootNode[] {
  const ls: Any[] = page.lemmas ?? [];
  if (!ls.length) return [];
  const link = (l: Any) => `com.kmaps.app://reader/qr/reader/lemma/${encodeURIComponent(l.id)}`;
  const inQ = ls.filter((l) => (l.count ?? 0) > 0);
  const bare = (x: string) => strip(x).replace(/[\u064B-\u0652\u0670\u0640ٰ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي');
  const seen = new Set(inQ.map((l) => bare(l.lemma)));
  const others = ls.filter((l) => !(l.count > 0)).filter((l) => { const k = bare(l.lemma); if (!k || seen.has(k)) return false; seen.add(k); return true; });
  const out: RootNode[] = [];
  // the Qurʾān's words once: word · pattern · class (its GT name in Arabic) · how often (owner: no word shown three times)
  // every Qurʾān word of the root as a card, most used first (owner, 2026-12-02: "all Qurʾān lemmas as a grid on the root")
  // the meaning's own short gloss — the words before its " — " explanation — without quote marks
  // the card is the word's technical view; its meanings are said once, in "What it means" — a verb's card carries its
  // ṣarf line instead («كَتَبَ يَكْتُبُ كَتْبًا …»)
  // sorted by family (owner, 2026-12-03: "sort by family"): each verb form in order (I, II, III …), the verb first, then
  // the nouns made from it — its maṣdar, its participles — each placed from the ṣarf lines, never by guess of meaning
  const lines = (page.families ?? []).flatMap((f: Any) => f.lines ?? []) as Any[];
  const vow = (x: string) => strip(x).replace(/[\u0670\u0640\u200e\u200f\u2066-\u2069]/g, '').replace(/ٱ/g, 'ا').replace(/[ًٌٍ]$/, '');
  const noTanwin = (x: string) => bare(strip(x).replace(/ًا$/, '').replace(/[ًٌٍ]/g, ''));
  const words = (x: Any) => strip(x.line).replace(/[\u200e\u200f\u2066-\u2069]/g, '').split(/\s+/).map((w: string, i: number) => (i > 2 ? w.replace(/^وَ/, '') : w));   // «… كَتْبًا وَكِتَابًا»
  const verbOf = (l: Any) => lines.findIndex((x) => vow(words(x)[0] ?? '') === vow(l.lemma));
  const familyOf = (l: Any): [number, number] => {
    const v = verbOf(l); if (v >= 0) return [v, 0];
    const b = noTanwin(l.lemma);
    for (let i = 0; i < lines.length; i++) {
      const w = words(lines[i]); const masdars = w.slice(2).map(noTanwin);
      if (masdars.includes(b)) return [i, 1];
      const pres = noTanwin(w[1] ?? '');
      if (lines[i].form !== 'I' && pres.length > 2 && b === 'م' + pres.slice(1)) return [i, 2];   // مُفْعِل / مُفْعَل of a derived form
    }
    const i = lines.findIndex((x) => x.form === 'I');
    return [i >= 0 ? i : lines.length, /^م/.test(b) ? 3 : 2];   // a noun of the bare pattern belongs to Form I
  };
  const byFamily = (a: Any, b: Any) => { const [fa, ka] = familyOf(a), [fb, kb] = familyOf(b); return fa - fb || ka - kb || Number(b.count ?? 0) - Number(a.count ?? 0); };
  // a verb's card carries its own ṣarf line (matched with its vowels, so كِتَاب and كَاتِب never take a verb's line)
  const sarfLine = (l: Any) => { const v = verbOf(l); return v >= 0 ? strip(lines[v].line) : null; };
  if (inQ.length) out.push({ kind: 'words', part: 'III', title: 'Its words in the Qurʾān', icon: 'character.book.closed',
    lemmas: [...inQ].sort(byFamily).map((l) => ({ w: strip(l.lemma), pattern: strip(l.wazn ?? l.pattern) || null,
      cls: strip(l.clsAr ?? l.cls ?? l.form) || null, n: Number(l.count) || null, en: sarfLine(l), url: link(l) })) });
  // the dictionaries' other words: verbs first (then by family), then nouns
  const isVerb = (l: Any) => /فِعْل|فعل/.test(strip(l.form)) && !/^م/.test(bare(l.lemma));
  if (others.length) out.push({ kind: 'words-more', part: 'III', title: 'Other words in the dictionaries', icon: 'books.vertical',
    tiles: [...others].sort((a, b) => Number(isVerb(b)) - Number(isVerb(a)) || byFamily(a, b)).map((l) => ({ label: strip(l.lemma), sub: strip(l.form) || null, url: link(l) })) });
  return out;
}

function aroundNodes(page: Any): RootNode[] {
  const out: RootNode[] = [];
  const ops: Any[] = page.opposites ?? [];
  if (ops.length) {
    const o = ops[0];
    out.push({ kind: 'pair', part: 'V', title: 'Its opposite', icon: 'arrow.left.arrow.right',
               graphic: { kind: 'compare', term: 'vs', left: { label: strip(page.root), labelAr: strip(page.root), items: [{ icon: 'arrow.up', en: brief(page.core?.en ?? '', 40) || strip(page.root) }] },
                          right: { label: strip(o.ar), labelAr: strip(o.ar), items: [{ icon: 'arrow.down', en: brief(o.en ?? '', 40) }] },
                          ...(strip(o.note) ? { details: [{ title: `${strip(o.ar)} — ${strip(o.en)}`, lines: [{ en: strip(o.note) }] }], detail_label: 'Why it is the opposite' } : {}) },
               text: ops.map((x) => `**${strip(x.ar)}** — ${strip(x.en)}`).join(' · ') });
  }
  for (const n of page.nearOverview ?? []) {
    const rows = (n.members ?? []).slice(0, 8).map((m: Any) => [strip(m.ar), strip(m.en)]);
    if (rows.length) out.push({ kind: 'near', part: 'V', title: strip(n.title) && !/·/.test(strip(n.title)) ? `Close in meaning: ${strip(n.title)}` : 'Close in meaning', icon: 'circle.grid.cross',
                                table: { head: ['word', 'what it says'], rows } });
  }
  return out;
}

/// Each word's meanings in the Qurʾān — its nuances, each with how often and where (QR display rows).
function meaningsNode(page: Any): RootNode | null {
  const ws = (page.lemmas ?? []).filter((l: Any) => (l.meanings ?? []).length);
  if (!ws.length) return null;
  const lines: string[] = [];
  for (const l of ws) {
    // the word alone on its line: an Arabic word and a count on one line reorder right-to-left ("×310 · سماء")
    lines.push(`**[${strip(l.lemma)}](com.kmaps.app://reader/qr/reader/lemma/${encodeURIComponent(l.id)})**`);
    for (const m of l.meanings) {
      const ay = (m.ayat ?? []).slice(0, 3).map((r: string) => `[${r}](${quranUrl(r)})`).join(' · ');
      lines.push(`- ${strip(m.en)}${m.n ? ` — ${m.n}×` : ''}${ay ? ` · ${ay}` : ''}`);
    }
  }
  return { kind: 'meanings', part: 'IV', title: 'Its meanings in the Qurʾān', icon: 'scope', text: lines.join('\n') };
}

/// The AL layers the registry marks for the root page, each drawn by its registry shape (fully from data: a new
/// layer with a registry row shows here with no code change). Codes drawn elsewhere on the page are skipped.
const DRAWN_ELSEWHERE = new Set(['200-LEM']);
export function presentedNodes(page: Any): RootNode[] {
  const out: RootNode[] = [];
  for (const L of (page.present ?? []) as Any[]) {
    if (DRAWN_ELSEWHERE.has(L.code)) continue;
    const rows: Any[] = L.rows ?? [];
    const base = { kind: `layer:${L.code}`, part: (L.part ?? 'II') as PartKey, title: strip(L.title) || null, icon: L.icon ?? null };
    const t = (x: unknown, n: number) => short(strip(x), n);
    // how many items and which icon each wears come from the registry row (present_max, present_item_icon; 0231)
    const cap = (d: number) => (typeof L.max === 'number' && L.max > 0 ? L.max : d);
    const ic = (d: string) => (typeof L.itemIcon === 'string' && L.itemIcon ? L.itemIcon : d);
    switch (L.shape) {
      case 'lede': out.push({ ...base, title: null, text: [t(rows[0]?.en, 200) && `**${t(rows[0]?.en, 200)}**`, t(rows[0]?.ar, 160)].filter(Boolean).join('\n\n') }); break;
      case 'authors': {
        // where the meaning starts, each reading ONCE (owner, 2026-12-02: "only unique — use infographics"): the books
        // grouped by the reading they give (reading_en, else the same words), the agreed reading first, each reading a
        // side of the graphic with its books as chips (oldest first); every book's own words open in the popup
        const p = rows.find((r) => r.note === 'primary');
        const byAge = [...rows].sort((a, b) => (a.count ?? 9999) - (b.count ?? 9999));
        const keyOf = (r: Any) => strip(r.reading) || foldEn(r.en);
        const groups: Array<{ en: string; ar: string | null; rows: Any[] }> = [];
        for (const r of byAge) { const k = keyOf(r); let g = groups.find((x) => (strip(x.rows[0].reading) || foldEn(x.rows[0].en)) === k);
          if (!g) { g = { en: strip(r.reading) || strip(r.en), ar: strip(r.readingAr) || null, rows: [] }; groups.push(g); } g.rows.push(r); }
        if (p) groups.sort((a, b) => Number(b.rows.includes(p)) - Number(a.rows.includes(p)));
        const who = (r: Any) => strip(r.who ?? r.label ?? '');
        const details = byAge.map((r) => {
          const url = r.source ? lexUrl({ source: r.source.slug, root: r.source.root }) : null;
          return { title: who(r), sub: [strip(r.source?.book ?? r.label ?? ''), r.count ? `ت ${r.count}هـ` : ''].filter(Boolean).join(' · ') || null,
            lines: [{ ar: strip(r.ar) || null, en: strip(r.en) || null }, ...((r.examples ?? []) as string[]).slice(0, 2).map((x) => ({ ar: strip(x), en: null }))].filter((l) => l.ar || l.en),
            more: url ? { label: 'Open the book', url } : null };
        });
        // THE structure, always (owner, 2026-12-02: "this will always be like that structure … this is good"): each
        // reading once, as a brick wall — the reading the gold foundation (English + Arabic), its books the bricks laid
        // on it in time order (author, book, year; the agreed one starred), and under each wall its books' own words
        // behind one button (the shared popup)
        groups.forEach((g, gi) => {
          const items = g.rows.map((r) => ({ icon: r === p ? 'star.fill' : 'book.closed', slab: who(r),
            ar: strip(r.source?.book ?? '') || who(r), en: r.count ? `${r.count}هـ` : '' }));
          const mine = details.filter((d) => g.rows.some((r) => who(r) === d.title));
          out.push({ ...base, kind: gi === 0 ? base.kind : `${base.kind}:${gi}`, title: null,
            graphic: { kind: 'bricks', term: g.en, termAr: g.ar ?? '', items, details: mine, detail_label: 'Each book’s own words' } });
        });
        break;
      }
      case 'timeline': {
        const g = { kind: 'timeline', items: rows.slice(0, cap(5)).map((r, i) => ({ label: [t(r.label, 18), r.count ? `ت ${r.count}هـ` : ''].filter(Boolean).join(' · ') || String(i + 1),
          icon: r.note === 'primary' ? 'star.fill' : ic('book.closed'), en: brief(r.en, 30), ...(r.note === 'primary' ? { focus: true } : {}) })) };
        const p = rows.find((r) => r.note === 'primary') ?? rows[0];
        // the timeline already shows the primary line: its quote stands alone only when the timeline cannot be drawn
        out.push({ ...base, title: base.title ? `${base.title} · ${rows.length}` : null, graphic: rows.length >= 3 ? g : null,
                   quotes: p ? [{ ar: p.ar, en: rows.length >= 3 ? null : p.en, cite: p.label ?? null, url: p.source ? lexUrl({ source: p.source.slug, root: p.source.root }) : null }] : null });
        break;
      }
      case 'steps': {
        const items = rows.map((r) => ({ icon: ic('arrow.up.right'), ar: t(r.ar, 24), en: brief(r.en, 26) }));
        // each step's fuller line, opened from the graphic (the reader's shared detail popup)
        const details = rows.map((r) => ({ title: strip(r.en) || null, lines: [{ ar: strip(r.ar) || null, en: strip(r.note) || null }].filter((l) => l.ar || l.en) }))
          .filter((d) => d.lines.length);
        const g0 = items.length <= 5 ? { kind: 'steps', items } : items.length <= 7 ? { kind: 'timeline', items: items.map((x, i) => ({ ...x, label: String(i + 1) })) } : null;
        const g = g0 && details.length ? { ...g0, details, detail_label: 'Each step, explained' } : g0;
        out.push({ ...base, graphic: g, text: g ? null : rows.map((r, i) => `${i + 1}. **${strip(r.en)}**${r.ar ? ` — ${strip(r.ar)}` : ''}`).join('\n') });
        break;
      }
      case 'chevrons':
        // one story of how the meaning grew: the arcs only when the root has no step-by-step stages
        if ((page.present ?? []).some((x: Any) => x.code === '16-TAT' && (x.rows ?? []).length >= 3)) break;
        for (const r of rows.slice(0, cap(2))) {
          const steps: Any[] = (r.extra?.steps ?? []).slice(0, 5);
          if (steps.length < 3) continue;
          out.push({ ...base, title: base.title, graphic: { kind: 'chevrons', items: steps.map((x, i) => ({
            icon: i === steps.length - 1 ? 'flag.checkered' : 'arrow.right.circle', en: brief(x.en, 18), ...(x.ar ? { ar: t(x.ar, 20) } : {}) })) } });
        }
        break;
      case 'petals': {
        // horizontal bars (owner, 2026-12-02: "bars instead — a better view"): each idea its title, its Arabic, and its
        // whole line on the bar — nothing cut off, nothing behind a tap
        const head = (r: Any) => strip(r.label && r.en ? r.label : (r.en ?? r.label ?? ''));
        const line = (r: Any) => strip(r.note ?? (r.label && r.en ? r.en : ''));
        // each bar its icon in the dark block: the registry's for the layer, else a set that reads as "ideas"
        const icons = typeof L.itemIcon === 'string' && L.itemIcon && L.itemIcon !== 'circle.hexagongrid' ? [L.itemIcon] : ['lightbulb.fill', 'arrow.triangle.branch', 'scalemass.fill', 'link'];   // the generic grid placeholder says nothing
        // a long line (a memory picture's story) keeps its first sentence on the bar; the whole of it opens from the
        // graphic's button (owner, 2026-12-02: the petals cut the words off — "use different for this")
        const first = (x: string) => { const m = x.match(/^.{45,}?[.!?](?=\s|$)/); return m ? m[0] : x; };   // a short opener takes the next sentence with it
        const shown = rows.slice(0, cap(4));
        const items = shown.map((r, i) => ({ icon: icons[i % icons.length], en: head(r), ...(r.ar && /[\u0600-\u06FF]/.test(strip(r.ar)) ? { ar: t(r.ar, 30) } : {}), label: first(line(r)) }))
          .filter((x) => x.en);
        const details = shown.filter((r) => first(line(r)) !== line(r)).map((r) => ({ title: head(r), lines: [{ ar: null, en: line(r) }] }));
        if (items.length) out.push({ ...base, graphic: { kind: 'bars', items, ...(details.length ? { details, detail_label: L.detailLabel ?? 'What each one means' } : {}) } });
        break;
      }
      // a few short items as a compact grid round the root (owner, 2026-12-02: the stacked cards wasted space)
      case 'hub': if (rows.length >= 3) { out.push({ ...base, graphic: { kind: 'hub', termAr: strip(page.root), term: t(L.title ?? '', 30),
                    items: rows.slice(0, cap(8)).map((r) => ({ icon: ic('tag.fill'), en: brief(r.en ?? r.label, 16), ...(/[\u0600-\u06FF]/.test(strip(r.ar)) ? { ar: t(r.ar, 18) } : {}) })) } }); break; }
      // fewer than three: fall through to badges
      case 'badges': out.push({ ...base, graphic: { kind: 'badges', items: rows.slice(0, cap(4)).map((r) => ({ icon: ic('tag.fill'), en: brief(r.en, 16), ...(r.ar ? { ar: t(r.ar, 20) } : {}),
                                points: [brief(r.note ?? '', 24)].filter(Boolean), ...(r.label ? { label: t(r.label, 18) } : {}) })) } }); break;
      case 'uses': {
        // how the root's verbs are used, as a reader asks it (owner, 2026-12-02: "not good" — a grid of grammar terms):
        // the verb with its particle, then what it means in plain words, each once; Qurʾān uses first, a tap opens the āyah
        const seen = new Set<string>();
        const items = rows.map((r) => ({ w: [strip(r.ar), strip(r.harf)].filter(Boolean).join(' '), en: plainMeaning(r.meaning), ref: /^\d+:\d+$/.test(strip(r.ref)) ? strip(r.ref) : null }))
          .filter((x) => x.w && x.en && !seen.has(x.en.toLowerCase()) && seen.add(x.en.toLowerCase()))
          .sort((a, b) => Number(!!b.ref) - Number(!!a.ref));
        if (items.length) out.push({ ...base, gloss: { general: [], groups: items.slice(0, cap(10)).map((x) => ({ w: x.w, n: null, url: null, words: [x.en],
          detail: { title: x.w, sub: null, lines: [{ ar: null, en: x.en, cite: x.ref ? `${L.refLabel ?? 'Qurʾān'} ${x.ref}` : null }],
                    more: x.ref ? { label: L.ayahLabel ?? 'Read the āyah', url: quranUrl(x.ref) } : null } })) } });
        break;
      }
      case 'table': {
        // a layer's rows as the page's rows (owner: no grid of raw keys): the word, then what it is in plain words; its
        // note opens in the popup
        const label = (x: unknown) => { const v = strip(x); return (L.labels?.[v] as string | undefined) ?? v.replace(/_/g, ' '); };
        const groups = rows.slice(0, cap(8)).map((r) => ({ w: t(r.ar ?? r.label, 40), n: null, url: null, words: [plainMeaning(r.en) || label(r.label)].filter(Boolean),
          detail: strip(r.note) ? { title: t(r.ar ?? r.label, 40), sub: label(r.label) || null, lines: [{ ar: /[\u0600-\u06FF]/.test(strip(r.note)) ? strip(r.note) : null, en: /[\u0600-\u06FF]/.test(strip(r.note)) ? null : strip(r.note) }] } : undefined }))
          .filter((g) => g.w && g.words.length);
        if (groups.length) out.push({ ...base, gloss: { general: [], groups } });
        break;
      }
      case 'compare': {
        const o = rows[0];
        out.push({ ...base, graphic: { kind: 'compare', term: 'vs',
          left: { label: strip(o?.extra?.forAr ?? page.root), labelAr: strip(o?.extra?.forAr ?? page.root), items: [{ icon: 'arrow.up', en: brief(o?.extra?.forEn ?? page.core?.en ?? '', 40) || strip(page.root) }] },
          right: { label: strip(o?.ar), labelAr: strip(o?.ar), items: [{ icon: 'arrow.down', en: brief(o?.en ?? '', 40) }] },
          ...(strip(o?.note) ? { details: [{ title: `${strip(o.ar)} — ${strip(o.en)}`, lines: [{ ar: null, en: strip(o.note) }] }], detail_label: L.detailLabel ?? 'Why it is the opposite' } : {}) } });
        break;
      }
      case 'tiles': out.push({ ...base, tiles: rows.filter((r) => strip(r.ar) !== strip(page.root)).map((r) => ({ label: strip(r.ar), sub: strip(r.label) || null, url: `com.kmaps.app://reader/qr/reader/root/${encodeURIComponent(strip(r.ar))}` })) }); break;
      case 'quotes': out.push({ ...base, quotes: rows.slice(0, cap(3)).map((r) => ({ en: t(r.en, 320), cite: r.source?.book ?? r.label ?? null })) }); break;
      default: break;
    }
  }
  return out;
}

/// A root with no authored presentation: the same six parts, from its data.
export function fallbackNodes(page: Any, books: Book[]): RootNode[] {
  const nodes: RootNode[] = [];
  const pic = page.picture;
  // the Core Picture rows say each book's first meaning in English; the picture's Arabic line is said only here
  const aslLine = [page.asl?.primary?.en].map(strip);
  const lede = [pic?.en, pic?.ar].map(strip).filter((x) => x && !aslLine.includes(x));
  const presented = presentedNodes(page);
  const has = (code: string) => presented.some((n) => n.kind === `layer:${code}`);
  if (!has('10-DNA') && (page.core?.headline || lede.length)) nodes.push({ kind: 'lede', part: 'top', text: [strip(page.core?.headline), ...lede].filter(Boolean).join('\n\n') });
  if (!has('12-ASL')) nodes.push(...aslNodes(page));
  if (!has('16-TAT') && !has('17-ARC')) nodes.push(...growthNodes(page));
  nodes.push(...presented);
  const dict = dictionariesNode(books); if (dict) nodes.push(dict);
  // the verb forms are each word card's ṣarf line (no separate table repeating the words)
  nodes.push(...wordsNodes(page));
  // the words' Qurʾān meanings are the tiles at the top of the page (rootGlance): not said again in part IV
  const preps: Any[] = page.preps ?? [];
  if (preps.length) nodes.push({ kind: 'preps', part: 'III', title: 'With prepositions', icon: 'arrow.triangle.branch',
    table: { head: ['use', 'meaning'], rows: preps.slice(0, 8).map((p) => [strip(p.usage ?? p.prep), strip(p.meaning)]) } });
  for (const c of (page.constructions ?? []).slice(0, 4)) {
    nodes.push({ kind: 'use', part: 'IV', title: `${plainUse(c.construction)}${c.count != null ? ` · ${c.count}×` : ''}`, icon: 'text.word.spacing',
                 text: [strip(c.line), strip(c.lineAr), strip(c.note)].filter(Boolean).join('\n\n') || null,
                 quotes: c.quote ? [{ ar: c.quote, en: c.quoteEn ?? null }] : null });
  }
  if (page.expressions?.length) nodes.push({ kind: 'expressions', part: 'IV', title: 'Set phrases', icon: 'quote.bubble' });
  nodes.push(...aroundNodes(page).filter((n) => !(n.kind === 'pair' && has('30-KIN'))));
  return nodes;
}

/// An authored node that names a data layer but carries none of it, filled from the page.
function filled(n: RootNode, page: Any, books: Book[]): RootNode[] {
  const empty = !n.graphic && !n.table && !n.tiles?.length && !n.lemmas?.length && !n.quotes?.length && !n.gloss?.groups?.length;
  if (!empty) return [n];
  const keep = (xs: RootNode[]) => xs.map((x, i) => (i === 0 ? { ...x, part: n.part, title: n.title ?? x.title, text: n.text ?? x.text, image: n.image ?? x.image, audio: n.audio ?? x.audio } : { ...x, part: n.part }));
  switch (n.kind) {
    case 'asl': { const pn = presentedNodes(page).filter((x) => x.kind === 'layer:12-ASL'); return keep(pn.length ? pn : aslNodes(page)).map((x) => ({ ...x, title: null })); }   // the part's heading says it
    case 'dictionaries': { const d = dictionariesNode(books); return d ? keep([d]) : []; }
    case 'growth': return keep(growthNodes(page));
    case 'words': return keep(wordsNodes(page));
    case 'grid': return [];   // the verb forms are the word cards' ṣarf lines — no table repeating them
    case 'meanings': return [];   // shown once, as the tiles at the top (rootGlance)
    case 'layers': return presentedNodes(page).filter((x) => x.part === n.part);
    default: return [n];
  }
}

/// Every Qurʾān meaning of a root's words, each once: the word, its meaning (the short gloss before " — "), the
/// particle its Arabic gloss names (كتب عليه → عَلَى), its count; the most used words first.
const PARTICLES: Array<[RegExp, string]> = [[/^(ل|لـ|له|لها|لهم|لك|لكم|لنا)$/, 'لِ'], [/^(علي|على|عليه|عليها|عليهم|عليكم)$/, 'عَلَى'],
  [/^(في|فيه|فيها|فيهم)$/, 'فِي'], [/^(إلى|الى|إليه|اليه|إليهم)$/, 'إِلَى'], [/^(ب|بـ|به|بها|بهم)$/, 'بِ'], [/^(من|منه|منها)$/, 'مِنْ'],
  [/^(عن|عنه|عنها)$/, 'عَنْ'], [/^(مع|معه|معهم)$/, 'مَعَ']];
export function rootGlance(page: Any): Array<{ w: string; en: string; ar: string | null; p: string | null; n: number | null; url?: string }> {
  const bare = (x: string) => strip(x).replace(/[\u064B-\u0655\u0670\u0640]/g, '');
  const out: Array<{ w: string; en: string; ar: string | null; p: string | null; n: number | null; url?: string }> = [];
  const seen = new Set<string>();
  const words = [...(page.lemmas ?? [])].filter((l: Any) => (Number(l.count) || 0) > 0 && (l.meanings ?? []).length)
    .sort((a: Any, b: Any) => Number(b.count) - Number(a.count));
  for (const l of words) for (const m of l.meanings) {
    const en = strip(m.en).split(' — ')[0].trim(); if (!en) continue;
    const key = en.toLowerCase(); if (seen.has(key)) continue; seen.add(key);
    const head = strip(m.ar ?? '').split(':')[0].trim().split(/\s+/);
    const pb = head.length >= 2 ? bare(head[1]) : '';
    out.push({ w: strip(l.lemma), en, ar: strip(m.ar ?? '').split(':').slice(1).join(':').trim() || null,
      p: pb ? PARTICLES.find(([r]) => r.test(pb))?.[1] ?? null : null, n: Number(m.n) || null,
      ...(l.id ? { url: `com.kmaps.app://reader/qr/reader/lemma/${encodeURIComponent(l.id)}` } : {}) });
  }
  return out;
}

/// A meaning cut into its short sense words: "height, loftiness; to rise high" → height · loftiness · to rise high.
export const senseWords = (en: string) => strip(en).split(/ — |;|,|\//).map((x) => x.replace(/^["“]|["”]$/g, '').trim())
  .filter((x) => x && x.length <= 34);

/// The root's general meaning: its own sense words (AL 10-DNA core), then each Qurʾān word — most used first — with
/// the sense words of its Qurʾān meanings, each word once on the page.
export function rootGeneral(page: Any) {
  const seen = new Set<string>();
  const once = (xs: string[]) => xs.filter((x) => { const k = x.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  const general = once(senseWords(page.core?.en ?? page.picture?.en ?? ''));
  const groups = [...(page.lemmas ?? [])].filter((l: Any) => (Number(l.count) || 0) > 0 && (l.meanings ?? []).length)
    .sort((a: Any, b: Any) => Number(b.count) - Number(a.count))
    .map((l: Any) => ({ w: strip(l.lemma), n: Number(l.count) || null, url: l.id ? `com.kmaps.app://reader/qr/reader/lemma/${encodeURIComponent(l.id)}` : null,
      // every sense of the word, each once on the page (owner: "all unique in one glance — rows"): a meaning's own
      // wording before its " — " explanation, kept whole
      words: once((l.meanings as Any[]).map((m) => strip(m.en).split(' — ')[0].replace(/^["“]|["”]$/g, '').trim()).filter(Boolean)),
      // a tap shows the evidence (owner, 2026-12-02: "the infographic on top can show evidence — view full meanings"):
      // its meanings in full, most used first, each with the book's Arabic gloss and its āyāt — three at most — then
      // the word's own page
      detail: { title: strip(l.lemma), sub: Number(l.count) ? `${Number(l.count)}× in the Qurʾān` : null,
        lines: [...(l.meanings as Any[])].sort((a, b) => (Number(b.n) || 0) - (Number(a.n) || 0)).slice(0, 3).map((m) => ({
          ar: strip(m.ar ?? '').split(':').slice(1).join(':').trim() || null, en: strip(m.en).replace(/^["“]|["”]$/g, '') || null,
          cite: [Number(m.n) ? `${Number(m.n)}×` : '', ((m.ayat ?? []) as string[]).slice(0, 3).join(' · ')].filter(Boolean).join(' — ') || null })),
        more: l.id ? { label: 'The whole word', url: `com.kmaps.app://reader/qr/reader/lemma/${encodeURIComponent(l.id)}` } : null } }))
    .filter((g) => g.words.length);
  return { general, groups };
}

/// "What it means" as bars (owner, 2026-12-02: "meaning on the top like this — compact, one heading, animated"): the
/// root's own sense as the lead line, then a bar per Qurʾān word — its icon by kind, the word in Arabic, its main meaning
/// as the title, its other meanings under it, its count on the tab; each word's evidence opens from the one button.
export function meaningBars(page: Any, general: ReturnType<typeof rootGeneral>) {
  const kindOf = (w: string) => (page.lemmas ?? []).find((l: Any) => strip(l.lemma) === w);
  const icon = (w: string) => {
    const l = kindOf(w); const c = strip(l?.clsAr ?? l?.cls ?? l?.form ?? '') + ' ' + strip(l?.wazn ?? l?.pattern ?? '');
    if (/مصدر/.test(c)) return 'book.closed.fill';   // a verbal noun (even «مصدر بمعنى المفعول») is a thing named
    if (/اسم الفاعل|فاعل/.test(c)) return 'person.fill';
    if (/اسم المفعول|مفعول/.test(c)) return 'checkmark.seal.fill';
    if (/باب|فَعَلَ|فعل|مُفَاعَلَة|اِفْتِعَال|تفعيل/.test(c)) return 'pencil.line';
    return 'book.closed.fill';
  };
  return { kind: 'bars', term: general.general.join(' · ') || null,
    items: general.groups.map((g) => ({ icon: icon(g.w), ar: g.w, en: g.words[0] ?? '', label: g.words.slice(1).join(' · ') || null, ref: g.n ? `${g.n}×` : null })),
    details: general.groups.map((g) => (g as Any).detail).filter(Boolean), detail_label: 'Where each one comes from' };
}

/// The whole page body: the parts in order, each a numbered band with its subtitle, its picture at its opening.
/// Arabic letters only, for comparing two ways of writing the same phrase.
const foldAr = (x: unknown) => strip(x).replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/[^\u0621-\u064A ]/g, '').replace(/\s+/g, ' ').trim();
/// An English phrase's letters only.
const foldEn = (x: unknown) => strip(x).toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();

/// The uses the page already gives with their āyah (part IV, "In the Qurʾān"), as folded Arabic: كَتَبَ على, لِـ كِتاب …
export function saidUses(page: Any): Set<string> {
  return new Set(((page.constructions ?? []) as Any[]).map((c) => foldAr(plainUse(c.construction))).filter(Boolean));
}

/// The set phrases block without the phrases the page already gives with their āyah.
export function withoutSaid(block: string | null, said: Set<string>): string | null {
  if (!block || !said.size) return block;
  const m = block.match(/^```expressions\n([\s\S]+)\n```$/); if (!m) return block;
  try {
    const fams = (JSON.parse(m[1]) as Any[]).map((f) => ({ ...f, items: (f.items ?? []).filter((i: Any) => !said.has(foldAr(i.ar))) })).filter((f) => f.items.length);
    return fams.length ? '```expressions\n' + JSON.stringify(fams) + '\n```' : null;
  } catch { return block; }
}

/// Every fact once: walking the page in order, a row (a word's sense, a use, a quote, a line) whose phrase the page has
/// already shown is dropped, and a block left with nothing is dropped with its heading. The uses the page gives with
/// their āyah (part IV) own those uses; each book's first meaning (part I) is the book's own and is never dropped.
export function uniqueNodes(nodes: RootNode[], page: Any, general: { general: string[]; groups: Array<{ words: string[] }> }): RootNode[] {
  const seen = new Set<string>();
  const key = (x: unknown) => { const k = foldEn(x); return k.split(' ').length >= 2 ? k : ''; };
  const add = (x: unknown) => { const k = key(x); if (k) seen.add(k); };
  const has = (x: unknown) => { const k = key(x); return !!k && seen.has(k); };
  for (const g of general.groups) g.words.forEach(add);
  const uses = saidUses(page);
  const own = (n: RootNode) => n.kind === 'asl' || n.kind.startsWith('layer:12-ASL') || n.kind === 'use';
  const out: RootNode[] = [];
  for (const n0 of nodes) {
    const n: RootNode = { ...n0 };
    if (!own(n)) {
      if (n.gloss) {
        const groups = n.gloss.groups.filter((g) => !(n.kind === 'layer:20-GOV' && uses.has(foldAr(g.w))))
          .map((g) => ({ ...g, words: g.words.filter((w) => !has(w)) })).filter((g) => g.words.length);
        n.gloss = groups.length ? { ...n.gloss, groups } : null;
      }
      if (n.text && has(n.text)) n.text = null;
      if (n.quotes) { n.quotes = n.quotes.filter((q) => !(q.en && has(q.en) && !q.ar)); if (!n.quotes.length) n.quotes = null; }
      if (n.table) { const rows = n.table.rows.filter((r) => !has(r[1])); n.table = rows.length ? { ...n.table, rows } : null; }
    }
    n.gloss?.groups.forEach((g) => g.words.forEach(add)); n.quotes?.forEach((q) => add(q.en)); n.table?.rows.forEach((r) => add(r[1]));
    if (n.text) add(n.text);
    const empty = !n.gloss && !n.text && !n.quotes?.length && !n.table && !n.graphic && !n.tiles?.length && !n.lemmas?.length && !n.image && !n.ayah && !n.doors?.length && !n.audio && !n.meaningTiles?.length;
    if (!empty || n.kind === 'expressions' || n.kind === 'narration') out.push(n);
  }
  return out;
}

export function presentationMd(page: Any, books: Book[], pres: RootPresentation | null, episodes: RootEpisode[],
                               expressionsMd: () => string | null): string {
  const authored = (pres?.nodes ?? []).length > 0;
  const all = authored ? pres!.nodes.flatMap((n) => filled(n, page, books)) : fallbackNodes(page, books);
  // an authored page keeps its own parts, but the memory pictures (72-MEM) are data every root page shows in part VI
  if (authored && !all.some((n) => n.kind === 'layer:72-MEM')) all.push(...presentedNodes(page).filter((n) => n.kind === 'layer:72-MEM'));
  // every dictionary that files the root, right under the root's name (owner, 2026-12-02: "this right under root")
  const dicts = all.filter((n) => n.kind === 'dictionaries');
  const nodes = all.filter((n) => n.kind !== 'dictionaries');
  // pictures: the hero first, then one at the opening of each part that has none of its own
  const pics = [...(pres?.images ?? [])];
  const used = new Set(nodes.map((n) => n.image?.url).filter(Boolean));
  const free = pics.filter((p) => !used.has(p.url));
  const links = linksOf(pres, episodes);
  const md: string[] = [];
  // at the very top, every meaning the Qurʾān gives the root's words (owner, 2026-12-02: "same here — the root's range
  // of meanings"): each tile its word, its meaning, the particle that brings it, how often — most used words first
  // at the very top, the root's meaning at a glance as a chip cloud (owner, 2026-12-02: "general root meaning — like
  // this, infographic style"): the root's own sense words, then each Qurʾān word with its senses — each word opens its page
  const general = rootGeneral(page);
  // with no word meanings yet there are no bars to draw: the root's own sense is said as a line, never an empty graphic
  if (general.groups.length) md.push('### What it means · معناه', '```graphic\n' + JSON.stringify(meaningBars(page, general)) + '\n```');
  else if (general.general.length) md.push('### What it means · معناه', `**${general.general.join(' · ')}**`);
  // the first meanings' tiles sit right under it, before the dictionaries (no heading)
  for (const n of all.filter((x) => x.meaningTiles?.length)) md.push(...nodeMd({ ...n, title: null }));
  for (const d of dicts) md.push(...nodeMd({ ...d, part: 'top' }));
  // every fact once (owner, 2026-12-02: "remove all duplication — just coherent, unique information"): the root's own
  // line is the meaning line above, so no lede says it again; then each later row that repeats a phrase is dropped
  // "Remember it" holds only the memory pictures (72-MEM), drawn as bars (owner, 2026-12-02: "use different for this");
  // the summary graphic that other layers put there only said the page again
  const kept = uniqueNodes(nodes.filter((n) => (n.part !== 'VI' || n.kind === 'layer:72-MEM') && !n.meaningTiles?.length && !(general.general.length && (n.kind === 'lede' || n.kind === 'layer:10-DNA'))), page, general);
  nodes.length = 0; nodes.push(...kept);
  const said = saidUses(page);
  const top = nodes.filter((n) => n.part === 'top');
  if (!top.some((n) => n.image) && free.length) { const p = free.shift()!; md.push(`::image[${p.alt}](${p.url})`); }
  for (const n of top) md.push(...nodeMd(n));
  for (const part of ORDER.slice(1) as Exclude<PartKey, 'top'>[]) {
    const ns = nodes.filter((n) => n.part === part);
    const exprHere = part === 'IV' && ns.some((n) => n.kind === 'expressions');
    if (!ns.length) continue;
    const h = { ...PARTS[part], ...(pres?.parts?.[part] ?? {}) };
    // like the doc reader (owner, 2026-12-02: "same as doc view reader"): a numbered band (01, 02 …) in its tone, no icon
    // anchored by the part's own key, so its voice clip (presentationVoice) finds the band whatever parts are empty
    md.push(`## ${h.en} · ${h.ar} {#part-${part}}`); if (h.sub) md.push(`*${h.sub}*`);
    if (!authored && !ns.some((n) => n.image) && free.length) { const p = free.shift()!; md.push(`::image[${p.alt}](${p.url})`); }
    for (const n of ns) {
      if (n.kind === 'expressions' && !n.table && !n.graphic) {
        if (n.title) md.push(`### ${strip(n.title)}`);
        if (n.text) md.push(n.text.trim());
        const block = exprHere ? withoutSaid(expressionsMd(), said) : null;
        if (block) md.push(block);
        continue;
      }
      md.push(...nodeMd(n));
    }
  }
  if (links.length) md.push(...nodeMd({ kind: 'links', part: 'VI', title: 'Watch and read more', icon: 'square.grid.2x2', tiles: links }));
  return md.join('\n\n');
}

/// The page read aloud, for the reader's header play icon: each part's narration clip in page order (the whole-root clip
/// is left out — the parts in a row are the whole). Null when the presentation has no voiced part.
export function presentationVoice(pres: RootPresentation | null): { status: string; sections: Array<{ title: string; url: string; seconds: number; anchor?: string }>; seconds: number } | null {
  const order: PartKey[] = ['top', 'I', 'II', 'III', 'IV', 'V', 'VI'];
  const clips = (pres?.nodes ?? []).filter((n) => n.kind === 'narration' && n.audio?.url)
    .sort((a, b) => order.indexOf(a.part) - order.indexOf(b.part))
    // each clip names the band it reads (its part's anchor): the reader puts a small play icon on that band
    .map((n) => ({ title: strip(n.audio!.label ?? '') || 'Listen', url: n.audio!.url, seconds: 0,
                   ...(n.part !== 'top' ? { anchor: `part-${n.part}` } : {}) }));
  return clips.length ? { status: 'done', sections: clips, seconds: 0 } : null;
}
