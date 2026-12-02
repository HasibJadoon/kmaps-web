// The app's one reader (owner, 2026-11-18: "one universal reader — the same for the lexicons"): a root's page and a
// lemma's page served as ReaderDocuments — head + reader markdown (kmaps-ios KMReader: `##` bands with `:icon:`, `>`
// panels, `|` tables, numbered steps, `::door[label | sub](url)` cards, `::word[word](url)` tiles, `- ` bullets whose links open the dictionaries).

export interface ReaderAddress { title: string; module: string; path: string }
export interface ReaderDocument {
  docId: string; title: string; titleAr?: string | null; kicker?: string | null; kickerAr?: string | null;
  badge?: string | null; facts?: string[]; body: string; siblings?: ReaderAddress[]; siblingsLabel?: string | null;
  marks?: { ref: string; domain: string } | null; cite?: string | null;
  /** read aloud: played from the reader's header icon */
  voice?: { status: string; sections: Array<{ title: string; url: string; seconds: number }>; seconds: number } | null;
}

type Src = { book: string; page?: number | null; source: string; root: string; block?: string | null };
type Any = Record<string, any>;
import { presentationMd, presentationVoice, type RootEpisode, type RootPresentation } from './root-presentation';
export type { RootEpisode, RootPresentation } from './root-presentation';

export const strip = (s: unknown): string =>
  typeof s === 'string' ? s.replace(/[‎‏⁦-⁩]/g, '').replace(/\s*\n+\s*/g, ' ').trim() : '';
const lexLink = (s: Src) => `com.kmaps.app://lexicon/reader/${encodeURIComponent(s.source)}/${encodeURIComponent(s.root)}`;
/// The books a line rests on, each a link to its entry: "[al-Rāghib 609](…) · [Ṣiḥāḥ 1528](…)".
export const cites = (ss: Src[] | null | undefined): string =>
  (ss ?? []).map((s) => `[${s.book}${s.page ? ` ${s.page}` : ''}](${lexLink(s)})`).join(' · ');
const withCites = (line: string, ss?: Src[] | null) => (ss?.length ? `${line} — ${cites(ss)}` : line);

/// A word as a small tile: the word, and under it a tiny caption — how often the Qurʾān uses it, and its form.
const lemmaTile = (l: Any) => {
  const cap = [l.count ? `${l.count}×` : null, strip(l.form) || null].filter(Boolean).join(' · ');
  return `::word[${strip(l.lemma)}${cap ? ` | ${cap}` : ''}](com.kmaps.app://reader/qr/reader/lemma/${encodeURIComponent(l.id)})`;
};

/// A root's expressions for the reader's ```expressions block, grouped by verb-form family (Form I … X, in that order):
/// each group headed by the family's GT name in Arabic and "Form N", then its expressions as plain rows — each with
/// its book, verses (each a link to the āyah) and explanation for when it is opened.
const FAMILY_ORDER = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
const expressionsBlock = (xs: Any[]) => {
  const groups = FAMILY_ORDER.map((f) => ({ f, items: xs.filter((x) => (x.family ?? 'i') === f) })).filter((g) => g.items.length);
  return ['```expressions', JSON.stringify(groups.map(({ f, items }) => ({
    family: f, name: strip(items[0].familyName) || null, en: strip(items[0].familyEn) || `Form ${f.toUpperCase()}`,
    items: items.map((x) => ({
      ar: strip(x.ar), en: strip(x.en) || null, type: strip(x.typeName) || null,
      source: strip(x.source) || null, explanation: strip(x.explanation) || null,
      refs: (Array.isArray(x.refs) ? x.refs : []).map((r: string) => ({ label: r, url: `com.kmaps.app://quran/${r.replace(':', '/')}` })),
    })),
  }))), '```'].join('\n');
};

function constructionsMd(cs: Any[]): string[] {
  const out: string[] = [];
  for (const c of cs) {
    out.push(`### ${strip(c.construction)}${c.count != null ? ` · ${c.count}×` : ''}`);
    if (c.line) out.push(strip(c.line));
    if (c.lineAr) out.push(strip(c.lineAr));
    if (c.note) out.push(withCites(strip(c.note), c.sources));
    if (c.quote) out.push(`> ${strip(c.quote)}${c.quoteEn ? `\n> *${strip(c.quoteEn)}*` : ''}`);
  }
  return out;
}

function opposites(os: Any[]): string[] {
  return os.map((o) => `- **${strip(o.ar)}** — ${strip(o.en)}${o.kind ? ` (${strip(o.kind)})` : ''}${o.note ? `. ${strip(o.note)}` : ''}${o.quote ? ` ${strip(o.quote)}` : ''}${o.sources?.length ? ` — ${cites(o.sources)}` : ''}`);
}

function prepsMd(ps: Any[]): string[] {
  return ps.map((p) => `- **${strip(p.usage ?? p.prep)}** — ${strip(p.meaning)}${p.name ? ` (${strip(p.name)})` : ''}${p.quote ? ` ${strip(p.quote)}` : ''}${p.sources?.length ? ` — ${cites(p.sources)}` : ''}`);
}

/// One verb table: its chips as a line, then label | value rows.
function tableMd(t: Any): string[] {
  const out = [`### ${strip(t.title)}${t.meaning ? ` — ${strip(t.meaning)}` : ''}`];
  const rows: string[][] = [];
  for (const row of t.table ?? []) for (const cell of row ?? []) if (cell?.label) rows.push([strip(cell.label), strip(cell.value)]);
  if (rows.length) out.push(rows.map((r) => `| ${r.join(' | ')} |`).join('\n'));
  return out;
}

/// How often the Qurʾān uses each seat of a root's verb family: one row per form/kind (qr_word_occurrence).
export type FamilyUse = { form_roman: string | null; stem_pos: string | null; gt_tense: string | null; gt_voice: string | null;
  gt_derivation_type: string | null; n: number; words: string | null; refs: string | null };

export type Seat = 'past' | 'pres' | 'masdar' | 'ap' | 'cmd' | 'nahy' | 'pastP' | 'presP' | 'pp';
export const SEAT_OF = (label: string): Seat | null => {
  const l = strip(label);
  if (l.includes('الماضي المجهول')) return 'pastP';
  if (l.includes('المضارع المجهول')) return 'presP';
  if (l.includes('اسم المفعول')) return 'pp';
  if (l.includes('اسم الفاعل')) return 'ap';
  if (l.includes('الأمر')) return 'cmd';
  if (l.includes('النهي')) return 'nahy';
  if (l.includes('المصدر')) return 'masdar';
  if (l.includes('المضارع')) return 'pres';
  if (l.includes('الماضي')) return 'past';
  return null;
};
const SEAT_NAME: Record<Seat, string> = { past: 'past', pres: 'present', masdar: 'verbal noun', ap: 'active participle', cmd: 'command',
  nahy: 'prohibition', pastP: 'past (passive)', presP: 'present (passive)', pp: 'passive participle' };
function seatOf(u: FamilyUse): Seat | null {
  const d = u.gt_derivation_type ?? '', t = u.gt_tense ?? '', passive = (u.gt_voice ?? '').endsWith('passive');
  if (d.endsWith('masdar')) return 'masdar';
  if (d.endsWith('active_participle')) return 'ap';
  if (d.endsWith('passive_participle')) return 'pp';
  if (u.stem_pos !== 'V') return null;
  if (t.endsWith('imperative')) return 'cmd';
  if (t.endsWith('perfect') && !t.endsWith('imperfect')) return passive ? 'pastP' : 'past';
  if (t.endsWith('imperfect')) return passive ? 'presP' : 'pres';
  return null;
}
export const bareAr = (x: string) => strip(x).replace(/[\u064B-\u0655\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي');

/// One verb form as the Bayyinah-style chart (owner, 2026-12-02: "each lemma — the full table of its verb family, as
/// Bayyinah has it, where there are words"): active and passive rows across past · present · verbal noun · participle ·
/// command · prohibition; a seat the Qurʾān uses carries its count, one it never uses stays grey; ▸ marks this word's
/// own seat. Under it the chant, then each used seat with its words and āyāt.
/// One verb form's paradigm as data (22-BAB as kept, each cell with its Qurʾān count, words and āyāt as links
/// {base, path}) — the build step stores it in a node's ui_json; the markdown path wraps it in a ```sarf fence.
export function sarfBlock(t: Any, uses: FamilyUse[], lemma: string | null) {
  const form = String(t.id ?? '').split(':').pop() || 'I';
  const cell: Partial<Record<Seat, string>> = {};
  for (const row of t.table ?? []) for (const c of row ?? []) { const k = c?.label ? SEAT_OF(c.label) : null; if (k && !cell[k]) cell[k] = strip(c.value); }
  const mine = uses.filter((u) => (u.form_roman ?? 'I') === form || (form === 'I' && !u.form_roman));
  const count: Partial<Record<Seat, { n: number; words: string[]; refs: string[] }>> = {};
  for (const u of mine) {
    const k = seatOf(u); if (!k) continue;
    const c = (count[k] ??= { n: 0, words: [], refs: [] });
    c.n += Number(u.n) || 0;
    c.words.push(...(u.words ?? '').split(',').map(strip).filter(Boolean));
    c.refs.push(...(u.refs ?? '').split(',').map(strip).filter(Boolean));
  }
  // this word's own seat: matched with its vowels (كَتَبَ, not كُتِبَ), by letters alone only when no seat matches so
  const voweled = (x: string) => strip(x).replace(/[\u0670\u0640]/g, '').replace(/ى/g, 'ي').replace(/[ًٌٍ]$/, '');
  const seats = Object.keys(cell) as Seat[];
  const ownSeat = !lemma ? null : (seats.find((k) => voweled(cell[k]!) === voweled(lemma))
    ?? seats.find((k) => bareAr(cell[k]!) === bareAr(lemma)) ?? null);

  // our paradigm, exactly as AL keeps it (22-BAB: the textbook ṣarf ṣaghīr rows in their own order — owner, 2026-12-02:
  // "paradigm, ours only"), drawn by the reader's ```sarf block: each cell its label over its form, a cell the Qurʾān
  // uses with its count, one it never uses faint, this word's cell ringed; the long ṣarf ṣaghīr (the chant) under it
  const NOUN = new Set<Seat>(['masdar', 'ap', 'pp']);
  // each seat once (the textbook repeats the maṣdar in its passive line), and the Qurʾān's own words and āyāt kept on
  // the cell itself — opened by a tap — so nothing is said twice (owner, 2026-12-02: "why repeating so many")
  const seen = new Set<string>();
  const rowsOut = (t.table ?? []).map((row: Any[]) => (row ?? []).filter((c: Any) => c?.label).flatMap((c: Any) => {
    const k = SEAT_OF(c.label);
    const key = k === 'masdar' ? 'masdar' : `${c.label}`;
    if (seen.has(key)) return [];
    seen.add(key);
    const q = k ? count[k] : undefined;
    return [{ label: strip(c.label), w: strip(c.value), kind: k && NOUN.has(k) ? 'noun' : 'verb',
      ...(k === 'nahy' ? { unknown: true } : k ? { n: q?.n ?? 0 } : {}), ...(k && k === ownSeat ? { own: true } : {}),
      ...(q && q.n > 0 ? { q: { words: [...new Set(q.words)].slice(0, 6),
        refs: [...new Set(q.refs)].slice(0, 8).map((r) => ({ label: r, base: 'app', path: `quran/${r.replace(':', '/')}` })) } } : {}) }];
  })).filter((r: Any[]) => r.length);
  return { title: strip(t.title), meaning: strip(t.meaning) || null, chips: (t.chips ?? []).map(strip) as string[], rows: rowsOut,
           chant: t.chant ? strip(t.chant) : null };
}

/// The markdown path (pages not yet built as nodes): the paradigm in a ```sarf fence, its links written out.
export function familyChartMd(t: Any, uses: FamilyUse[], lemma: string | null): string[] {
  const b = sarfBlock(t, uses, lemma);
  const rows = b.rows.map((r: Any[]) => r.map((c: Any) => (c.q ? { ...c, q: { ...c.q, refs: c.q.refs.map((x: Any) => ({ label: x.label, url: `com.kmaps.app://${x.path}` })) } } : c)));
  const labels = { chant: 'الصرف الصغير', verb: 'verb · فعل', noun: 'noun · اسم', absent: 'not in the Qurʾān' };
  return [`### ${b.title}${b.meaning ? ` — ${b.meaning}` : ''}`,
    '```sarf\n' + JSON.stringify({ chips: b.chips, rows, ...(b.chant ? { chant: b.chant } : {}), labels }) + '\n```'];
}

/// (matched on bare letters: ى read as ي, أ/إ as ا) The particles a verb is used with, written one way: لِ, عَلَى, فِي, إِلَى, بِ, مِنْ, عَنْ, مَعَ (a pronoun on it set aside).
const PARTICLE: Array<[RegExp, string]> = [[/^(ل|لـ|له|لها|لهم|لك|لكم|لنا)$/, 'لِ'], [/^(علي|عليه|عليها|عليهم|عليكم)$/, 'عَلَى'],
  [/^(في|فيه|فيها|فيهم)$/, 'فِي'], [/^(الي|اليه|اليهم)$/, 'إِلَى'], [/^(ب|بـ|به|بها|بهم)$/, 'بِ'], [/^(من|منه|منها)$/, 'مِنْ'],
  [/^(عن|عنه|عنها)$/, 'عَنْ'], [/^(مع|معه|معهم)$/, 'مَعَ']];
export const particle = (x: string): string | null => { const b = bareAr(x).replace(/[^\u0621-\u064A]/g, ''); return PARTICLE.find(([r]) => r.test(b))?.[1] ?? null; };

/// Under a form's chart (owner, 2026-12-02: "underneath, the range of meaning for each form — كَتَبَ / كَتَبَ إلى / كَتَبَ في /
/// كَتَبَ لـ — and any change in meaning, mutaʿaddī bi-ḥarf"): the dictionary head line, how the verb takes its object
/// alone and with each particle (the meaning each gives, the kind of particle, how often the Qurʾān has it), and the
/// form's meanings across the Qurʾān.
/// Lane's senses for one form or noun, each its label, the Arabic use and his English; a door to his whole article.
export function laneSensesMd(sec: Any, root: string, title: string): string[] {
  const ss: Any[] = (sec?.senses ?? []).slice(0, 12);
  if (!ss.length) return [];
  return [`#### ${title}`,
    ss.map((x) => `- **${strip(x.label)}${x.ar ? ` · ${strip(x.ar)}` : ''}** — ${strip(x.en)}`).join('\n'),
    `::word[Lane | the whole entry](com.kmaps.app://reader/al/reader/entry/lane_lexicon/${encodeURIComponent(root)})`];
}

/// The lemma page's layers under a form when the registry cannot be read: the same order and titles as 0232 seeds.
export const LEMMA_LAYERS_DEFAULT = [
  { code: '22-BAB', shape: 'chart', title_en: 'The verb family', title_ar: 'الصرف' },
  { code: '20-GOV', shape: 'government', title_en: 'With and without prepositions', title_ar: 'التعدية وحروف الجر' },
  { code: '14-SENSE', shape: 'range', title_en: 'Its range of meaning', title_ar: 'نطاق المعنى' },
];
LEMMA_LAYERS_DEFAULT.splice(1, 0, { code: '010-SRC', shape: 'lane', title_en: 'Its range in Lane', title_ar: 'نطاق المعنى عند لين' });

export function formSenseMd(t: Any, meanings: Any[], constructions: Any[], lane: Any | null = null, root = '',
                            layers: Any[] = LEMMA_LAYERS_DEFAULT): string[] {
  const head = (L: Any | null, extra = '') => `#### ${[strip(L?.title_en), strip(L?.title_ar)].filter(Boolean).join(' · ')}${extra}`;
  const layerOf = (shape: string) => layers.find((l) => l.shape === shape) ?? null;
  const cell = (k: Seat) => { for (const row of t.table ?? []) for (const c of row ?? []) if (c?.label && SEAT_OF(c.label) === k) return strip(c.value); return ''; };
  const past = cell('past'), pres = cell('pres');
  const masadir = (Array.isArray(t.masadir) && t.masadir.length ? t.masadir.map(strip) : [cell('masdar')]).filter(Boolean);
  // each particle once: the books' own (with their meaning and sources), then those the Qurʾān's meanings show
  type Row = { p: string; meaning: string; name: string; n: number | null; at: string };
  const rows: Row[] = [];
  const quoteRef = (q: string) => { const m = strip(q).match(/(\d+:\d+)\s*$/); return m ? `[${m[1]}](com.kmaps.app://quran/${m[1].replace(':', '/')})` : ''; };
  const countOf = (p: string) => {
    const hit = constructions.filter((c) => { const m = strip(c.construction ?? '').match(/\(([^)]+)\)/); return m && particle(m[1]) === p; });
    return hit.length ? hit.reduce((n, c) => n + (Number(c.count) || 0), 0) : null;
  };
  for (const x of t.preps ?? []) {
    const p = particle(strip(x.prep ?? '')) ?? strip(x.prep ?? '');
    if (!p || rows.some((r) => r.p === p)) continue;
    // its count from the constructions, else from the Qurʾān meaning that names this particle
    const fromMeaning = meanings.find((m) => { const k = strip(m.ar ?? '').split(':')[0].trim().split(/\s+/); return k.length >= 2 && particle(k[1]) === p; });
    rows.push({ p, meaning: strip(x.meaning), name: strip(x.name), n: countOf(p) || (Number(fromMeaning?.n) || null), at: x.quote ? `${strip(x.quote).replace(/\s*\d+:\d+\s*$/, '')} ${quoteRef(x.quote)}`.trim() : '' });
  }
  for (const m of meanings) {
    const toks = strip(m.ar ?? '').split(':')[0].trim().split(/\s+/);
    const p = toks.length >= 2 ? particle(toks[1]) : null;
    if (!p || rows.some((r) => r.p === p)) continue;
    const ay = (m.ayat ?? [])[0];
    rows.push({ p, meaning: strip(m.en), name: '', n: Number(m.n) || null, at: ay ? `[${ay}](com.kmaps.app://quran/${String(ay).replace(':', '/')})` : '' });
  }
  const out: string[] = [];
  if (past) out.push(`**${[past, ...rows.map((r) => `${past} ${r.p}`)].join(' / ')}${pres ? ` — ${pres}` : ''}${masadir.length ? `، ${masadir.join(' و')}` : ''}**`);
  // how it takes its object: alone (its chips say: by itself, by doubling, intransitive …), then by each particle
  const alone = (t.chips ?? []).map(strip).find((c: string) => /متعد|لازم|تعدية/.test(c)) ?? '';
  // each part drawn as its root layer says (20-GOV, 14-SENSE, 010-SRC …), in the registry's order
  const parts: Record<string, () => string[]> = {};
  parts.government = () => {
    if (!past || !(rows.length || alone)) return [];
    const o: string[] = [];
    o.push(head(layerOf('government')));
    // three columns: the use (with how it takes its object), its meaning, where the Qurʾān has it
    o.push(['| use | meaning | in the Qurʾān |', '|---|---|---|',
      `| ${past}${alone ? ` (${alone})` : ''} | ${strip(t.meaning) || '—'} | — |`,
      ...rows.map((r) => `| ${past} ${r.p} (${r.name || 'متعدٍّ بحرف'}) | ${r.meaning || '—'} | ${[r.n ? `${r.n}×` : '', r.at].filter(Boolean).join(' ') || '—'} |`)].join('\n'));
    return o;
  };
  parts.range = () => {
    if (!meanings.length) return [];
    return [head(layerOf('range'), past ? ` (${past})` : ''), meanings.map((m) => {
      const ay = (m.ayat ?? []).slice(0, 4).map((r: string) => `[${r}](com.kmaps.app://quran/${r.replace(':', '/')})`).join(' · ');
      return `- **${strip(m.en)}**${m.n ? ` · ${m.n}×` : ''}${m.ar ? `\n  ${strip(m.ar)}` : ''}${ay ? `\n  ${ay}` : ''}`;
    }).join('\n')];
  };
  // the dictionary's whole range for this form, as Lane gives it (owner: "check Lane gives a good range of meanings")
  parts.lane = () => (lane ? laneSensesMd(lane, root, head(layerOf('lane'), `${lane.roman ? ` (Form ${lane.roman})` : ''} · ${(lane.senses ?? []).length} senses`).slice(5)) : []);
  for (const L of layers) if (parts[L.shape]) out.push(...parts[L.shape]());
  return out;
}

/// A root's page (the Root Synthesis view): head + its presentation in six parts — authored narrative nodes from CM
/// when the root has them, else the same parts from its mined data (root-presentation.ts) — with doors to its slides,
/// its full story and its Root Stories episodes.
export function rootReaderDoc(page: Any, dictionaries: Array<{ slug: string; title: string; key: string; author?: string | null; death?: number | null }>,
                              pres: RootPresentation | null = null, episodes: RootEpisode[] = []): ReaderDocument {
  const body = presentationMd(page, dictionaries, pres, episodes,
                              () => (page.expressions?.length ? expressionsBlock(page.expressions) : null));
  const root = strip(page.root);
  return {
    docId: `QR:ROOT:${root}`,
    title: root,
    kicker: 'Root',
    kickerAr: 'الجذر',
    badge: page.count != null ? `${page.count}× in the Qurʾān` : null,
    facts: [dictionaries.length ? `${dictionaries.length} dictionaries` : null, page.lemmas?.length ? `${page.lemmas.length} words` : null]
      .filter((x): x is string => !!x),
    body,
    voice: presentationVoice(pres),
    marks: { ref: `QRROOT:${root}`, domain: 'lexicon' },
  };
}

/// A lemma's page: what it is (form, pattern, origin), how its meaning moves, its plurals, its verb tables, its
/// prepositions, its ranges across the Qurʾān, how it is used, near words, opposites, and a door to its root.
export function lemmaReaderDoc(page: Any): ReaderDocument {
  const md: string[] = [];
  const t = (x: unknown) => strip(x);
  // clean and in order (owner, 2026-12-02 audit): what the word is → how its meaning moves → its meanings in the Qurʾān
  // (each with how often and where) → its senses in the books → plurals, tables, prepositions, uses, near, opposite
  if (page.gloss) md.push(`**${t(page.gloss)}**`);
  const o = page.origin;
  const wz = page.wazn;
  if (wz || o) {
    md.push('## :textformat.abc: What the word is · الصيغة {#what}');
    // the word in the middle, what it is around it (owner, 2026-12-02: the plain table was "rubbish")
    const facts: Array<[string, string, string]> = [];
    if (wz?.pattern) facts.push(['square.grid.3x3', 'pattern', t(wz.pattern)]);
    if (wz?.clsAr || wz?.cls) facts.push(['tag.fill', 'class', t(wz.clsAr ?? wz.cls)]);
    if (wz?.baseVerb || o?.verb) facts.push(['arrow.up.forward', 'from the verb', t(wz?.baseVerb ?? o?.verb)]);
    if (wz?.transitivity) facts.push(['arrow.left.and.right', 'the verb', t(wz.transitivity)]);
    if (o?.family) facts.push(['circle.hexagongrid', 'family', t(o.family)]);
    if (facts.length >= 3) md.push('```graphic\n' + JSON.stringify({ kind: 'hub', termAr: t(page.lemma), term: t(page.gloss ?? '').slice(0, 30),
      items: facts.map(([icon, en, v]) => (/[\u0600-\u06FF]/.test(v) ? { icon, en, ar: v } : { icon, en: `${en}: ${v}` })) }) + '\n```');
    else if (facts.length) md.push(['| | |', '|---|---|', ...facts.map(([, a, b]) => `| ${a} | ${b} |`)].join('\n'));
    if (wz?.quote) {
      const books = String((wz.source as Src | undefined)?.book ?? '').split('+').map((x) => x.trim()).filter(Boolean)
        .map((b) => page.bookTitles?.[b] ?? b.replace(/_/g, ' '));
      md.push(`> ${t(wz.quote)}${books.length ? `\n> — ${books.join(' · ')}` : ''}`);
    }
    if (o?.meaning) md.push(`*${t(o.meaning)}*`);
  }
  const steps: string[] = (page.arcSteps ?? []).map((s: Any) => t(typeof s === 'string' ? s : s.en ?? s.label ?? '')).filter(Boolean);
  if (steps.length) {
    md.push('## :arrow.right.circle: How the meaning moves · المسار {#arc}');
    if (steps.length >= 3 && steps.length <= 5) md.push('```graphic\n' + JSON.stringify({ kind: 'chevrons', items: steps.map((s, i) => ({
      icon: i === steps.length - 1 ? 'flag.checkered' : 'arrow.right.circle', en: s.length > 44 ? `${s.slice(0, 43)}…` : s })) }) + '\n```');
    else md.push(steps.join(' → '));
  }
  const ms: Any[] = page.meanings ?? [];
  const isVerbOf = (x: Any) => { const v = (x.table?.[0] ?? []).find((c: Any) => c?.label && SEAT_OF(c.label) === 'past')?.value; return v && page.lemma && bareAr(v) === bareAr(page.lemma); };
  const formMeanings = (x: Any): Any[] => {
    if (isVerbOf(x)) return ms;
    const v = (x.table?.[0] ?? []).find((c: Any) => c?.label && SEAT_OF(c.label) === 'past')?.value;
    const hit = v ? (page.formVerbs ?? []).find((l: Any) => bareAr(l.lemma ?? '') === bareAr(v)) : null;
    return hit?.meanings ?? [];
  };
  // Lane's section for a form (by its number) and for this word when it is a noun (by its head word)
  const laneOf = (x: Any) => { const r = String(x.id ?? '').split(':').pop(); return (page.laneForms ?? []).find((l: Any) => l.roman && l.roman === r) ?? null; };
  const laneNoun = !(page.tables ?? []).some(isVerbOf) && page.lemma
    ? (page.laneForms ?? []).find((l: Any) => !l.form && strip(l.head).split(/\s+/).some((h: string) => bareAr(h) === bareAr(page.lemma))) ?? null : null;
  // a verb's meanings stand under its chart (with its prepositions); a noun keeps its own here
  const meaningsUnder = !!page.familyUse && (page.tables ?? []).some(isVerbOf);
  if (ms.length && !meaningsUnder) {
    md.push('## :scope: Its meanings in the Qurʾān · المعاني {#ranges}');
    for (const m of ms) {
      const ay = (m.ayat ?? []).slice(0, 4).map((r: string) => `[${r}](com.kmaps.app://quran/${r.replace(':', '/')})`).join(' · ');
      md.push(`- **${t(m.en)}**${m.n ? ` · ${m.n}×` : ''}${m.ar ? `\n  ${t(m.ar)}` : ''}${ay ? `\n  ${ay}` : ''}`);
    }
  }
  if (laneNoun) md.push('## :books.vertical: In Lane · لين {#lane}', ...laneSensesMd(laneNoun, strip(page.root ?? '').replace(/\s+/g, ''), `${strip(laneNoun.head)} · ${(laneNoun.senses ?? []).length} senses`).slice(1));
  const senses: Any[] = (page.ranges ?? []).flatMap((r: Any) => r.senses ?? []);
  if (senses.length) {
    md.push('## :books.vertical: In the books · في المعاجم {#senses}');
    for (const s of senses) md.push(`- **${t(s.en)}**${s.ar ? ` — ${t(s.ar)}` : ''}${(s.quotes ?? []).length ? `\n  ${(s.quotes as unknown[]).map(t).filter(Boolean).slice(0, 2).join(' · ')}` : ''}`);
  }
  const plurals = [...(page.plurals ?? []), ...(page.otherPlurals ?? [])];
  if (plurals.length) {
    md.push('## :square.stack.3d.up: Plurals · الجموع {#plurals}');
    for (const p of plurals) md.push(`- **${t(p.ar ?? p.plural ?? p.form ?? '')}**${p.pattern ? ` (${t(p.pattern)})` : ''}${p.count != null ? ` — ${p.count}×` : ''}${p.note ? ` — ${t(p.note)}` : ''}`);
  }
  const layers: Any[] = page.lemmaLayers?.length ? page.lemmaLayers : LEMMA_LAYERS_DEFAULT;
  const chartL = layers.find((l) => l.shape === 'chart') ?? LEMMA_LAYERS_DEFAULT[0];
  if (page.tables?.length) md.push(`## :tablecells: ${[strip(chartL.title_en), strip(chartL.title_ar)].filter(Boolean).join(' · ')} {#tables}`,
    ...page.tables.flatMap((x: Any) => (page.familyUse
      ? [...familyChartMd(x, page.familyUse, page.lemma), ...formSenseMd(x, formMeanings(x), page.constructions ?? [], laneOf(x), strip(page.root ?? '').replace(/\s+/g, ''), layers)]
      : tableMd(x))));
  // the prepositions now stand under each form's chart; listed here only when there is no chart
  const prepsUnder = !!page.familyUse && (page.tables ?? []).some((x: Any) => (x.preps ?? []).length);
  if (page.preps?.length && !prepsUnder) md.push('## :arrow.triangle.branch: Prepositions · حروف الجر {#preps}', ...prepsMd(page.preps));
  if (page.constructions?.length) md.push('## :text.word.spacing: How it is used · التراكيب {#uses}', ...constructionsMd(page.constructions));
  for (const n of page.near ?? []) {
    md.push(`## :circle.grid.cross: Near in meaning · ${t(n.titleAr ?? n.title)} {#near}`);
    if (n.contrast) md.push(withCites(t(n.contrast), n.sources));
  }
  if (page.opposites?.length) md.push('## :arrow.left.arrow.right: Opposites · الأضداد {#opposites}', ...opposites(page.opposites));
  const root = strip(page.root);
  if (root) md.push(`::word[${root} | the root](com.kmaps.app://reader/qr/reader/root/${encodeURIComponent(root)})`);

  return {
    docId: `QR:LEMMA:${page.id}`,
    title: strip(page.lemma),
    kicker: 'Word',
    kickerAr: 'اللفظة',
    badge: page.count != null ? `${page.count}× in the Qurʾān` : null,
    facts: [page.wazn?.pattern ?? page.pattern, page.wazn?.clsAr ?? page.form, root ? `الجذر ${root}` : null].filter(Boolean).map(strip),
    body: md.join('\n\n') || 'This word has no page yet.',
    marks: { ref: `QRLEMMA:${page.id}`, domain: 'lexicon' },
  };
}
