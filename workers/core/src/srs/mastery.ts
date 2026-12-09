// Mastery (owner 2026-12-09/10): everything the learner has PRACTISED in the Qurʾān, sorted onto shelves — the owner's
// concept groups (2026-12-10): Lexical — root · word · expression · verbal idiom; Verse — difficult translation ·
// satellite / motif (key terms: Allāh, al-Kitāb, Taqwā …); Grammar & balāgha — grammar · balāgha.
// The old skill drills (listen & fill, mark, build, catch, shadow …) are not mastery items and are left out.
// Only practised drills count (card_state <> 'new'): what sits in a bank was never studied.

export type Shelf = 'root' | 'words' | 'expressions' | 'idioms' | 'verses' | 'satellites' | 'grammar' | 'balagha';

export interface MasteryCard {
  id: string;
  card_kind: string | null;
  resource_type: string;
  resource_ref: string;
  root_norm: string | null;
  front_text: string;
  extra_json: string | null;
  intro_surah: number | null;
  intro_ayah: number | null;
  card_state: string;
  stability: number | null;
  difficulty: number | null;
  lapses: number;
  next_review_at: string | null;
}

export interface Placement {
  shelf: Shelf;
  /** the item on its shelf: a root, an expression's id, a verse "s:a", a key term's slug */
  key: string;
  /** a root's word, when the drill names one */
  word?: string;
  /** the root a word belongs to (words shelf) */
  root?: string;
  /** what a grammar / balāgha drill asks about: the word or the sentence */
  target?: string;
  /** the drill's kind, to name a grammar / balāgha item */
  kind?: string;
  /** what to call the item, read off the drill itself */
  label?: string;
}

const ROOT = '[\\u0621-\\u064A]{2,4}';
// the root itself: which root a word comes from, its ṣarf, its range of senses
const ROOT_REFS: RegExp[] = [
  new RegExp(`^QR:vocab:root:(${ROOT}):(.+)$`),                      // QR:vocab:root:اله:إِلَٰه — root, then its word
  new RegExp(`^QR:sarf:root:(${ROOT})$`),
  new RegExp(`^QR:sarf:[a-z_]+:SV:(${ROOT})(?::|$)`),               // QR:sarf:table:SV:نزل:II:2.0
  new RegExp(`^DRL:QR:DL:rg:[a-z_]+:(${ROOT})(?::|$)`),             // DRL:QR:DL:rg:sense:اله:0:21:43
];
// the root's story across the Qurʾān (its arc)
const STORY_REFS: RegExp[] = [
  new RegExp(`^QR:arc:[a-z_]+:ARC:(${ROOT})(?::|$)`),
  new RegExp(`^QR:arc2:arc_core:(${ROOT})$`),
];
// its words: a form met in the āyah, a kin word of the same root
const WORD_REF = new RegExp(`^QR:vocab:(?:form|kin):(${ROOT}):(.+)$`);

const GRAMMAR_KINDS = new Set(['irab', 'grammar', 'wordclass', 'sentpart', 'ss']);
const BALAGHA_KINDS = new Set(['balagha']);
const KIND_NAME: Record<string, string> = {
  irab: 'Iʿrāb', grammar: 'Grammar', wordclass: 'Word class', sentpart: 'Sentence parts', ss: 'Structure', balagha: 'Balāgha',
};

/** What a grammar or balāgha drill asks about: its second line when that is Arabic ("قَبْلَهُمْ — ?"), else the
 *  passage it shows on the first line (the sentence a tree is built for, the phrase a balāgha point is made on). */
export function targetOf(front: string | null | undefined): string {
  const [l1 = '', l2 = ''] = (front ?? '').split('\n').map((x) => x.trim());
  const t2 = l2.split(' — ')[0].trim();
  return /^[\u0600-\u06FF]/.test(t2) ? t2 : l1;
}

const EXPRESSION_KINDS = new Set(['expression', 'idiom', 'verbal_idiom']);
const VERSE_KINDS = new Set(['translation', 'transbuild', 'translation_compare']);

const firstLine = (s: string | null | undefined) => (s ?? '').split('\n')[0].trim();

function drillOf(c: MasteryCard): Record<string, unknown> | null {
  if (!c.extra_json) return null;
  try { return (JSON.parse(c.extra_json) as { drill?: Record<string, unknown> }).drill ?? null; } catch { return null; }
}

/** Where a practised Qurʾān drill sits on the mastery shelves, or null when it is a plain skill drill. */
export function place(c: MasteryCard): Placement | null {
  const ref = c.resource_ref ?? '';
  const kind = c.card_kind ?? '';

  // satellites: a key term's story (QR:keyterm:story:KS:<term>:<n>) and its word/gloss drills (…|kitāb:40:2)
  const ks = /^QR:keyterm:story:KS:([a-z_]+):/.exec(ref);
  if (ks) return { shelf: 'satellites', key: ks[1], label: firstLine(c.front_text).split(' — ')[0] || undefined };
  const kt = /^QR:keyterm:kt_[a-z]+:.*\|([^:|]+):\d+:\d+$/.exec(ref);
  if (kt) return { shelf: 'satellites', key: kt[1].normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[ʿʾ'-]/g, '').toLowerCase(),
                   // the term's own name, only where the card opens with it ("حِزْب (ḥizb) — ?"); a word drill opens with its āyah
                   label: /^([\u0600-\u06FF]\S*) \(/.exec(firstLine(c.front_text))?.[1] };

  // the root's story
  for (const re of STORY_REFS) {
    const m = re.exec(ref);
    if (m) return { shelf: 'root', key: m[1] };   // the root's story is the root's own concept
  }
  // its words
  const wm = WORD_REF.exec(ref);
  if (wm) return { shelf: 'words', key: wm[2].trim(), root: wm[1], word: wm[2].trim() };
  // the root itself (a sense drill that names its word is about that word)
  for (const re of ROOT_REFS) {
    const m = re.exec(ref);
    if (m) {
      const drill = kind === 'vocab_range' ? drillOf(c) : null;
      const named = typeof drill?.prompt === 'string' ? drill.prompt.trim() : '';
      if (named) return { shelf: 'words', key: named, root: m[1], word: named };
      return { shelf: 'root', key: m[1], word: m[2]?.trim() || undefined };
    }
  }
  if (c.root_norm && (c.resource_type === 'root' || c.resource_type === 'lemma' || c.resource_type === 'word')) {
    if (c.resource_type === 'root') return { shelf: 'root', key: c.root_norm };
    const w = firstLine(c.front_text).split(/\s/)[0];
    if (w) return { shelf: 'words', key: w, root: c.root_norm, word: w };
  }

  // grammar and balāgha: one item per thing asked about, at its āyah
  if (GRAMMAR_KINDS.has(kind) || BALAGHA_KINDS.has(kind)) {
    const target = targetOf(c.front_text);
    const at = c.intro_surah && c.intro_ayah ? `${c.intro_surah}:${c.intro_ayah}` : '';
    const norm = target.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[^\u0621-\u064A]/g, '');
    if (target) return { shelf: BALAGHA_KINDS.has(kind) ? 'balagha' : 'grammar', key: `${at}|${norm}`, target, kind };
  }

  // expressions: one item per expression, whichever drill met it (ex_meaning / ex_where / idiom share the id)
  if (EXPRESSION_KINDS.has(kind) && ref.startsWith('QR:')) {
    // QE:40:2:TANZIL_AL_KITAB (a Qurʾānic expression) · VI:40:4:285 (a verbal idiom at its place)
    const id = /QE:\d+:\d+:[A-Z0-9_]+|VI:\d+:\d+:\d+/.exec(ref)?.[0];
    const key = id ?? ref;
    const meaningFirst = /:ex_meaning:|^QR:idiom:/.test(ref);
    // a verbal idiom (VI:…, an idiom drill) is its own concept; the rest are Qurʾānic expressions
    const idiom = /^VI:/.test(key) || kind === 'idiom' || kind === 'verbal_idiom';
    return { shelf: idiom ? 'idioms' : 'expressions', key, label: meaningFirst ? firstLine(c.front_text) || undefined : undefined };
  }

  // verses → translation
  if (VERSE_KINDS.has(kind)) {
    const m = /(?:^|:)(\d{1,3}):(\d{1,3})(?::|$)/.exec(ref);
    const key = m ? `${m[1]}:${m[2]}` : (c.intro_surah && c.intro_ayah ? `${c.intro_surah}:${c.intro_ayah}` : null);
    // the English the learner built is what names the verse (transbuild / translation cards open with it)
    const en = kind === 'translation_compare' ? '' : firstLine(c.front_text);
    if (key) return { shelf: 'verses', key, ...(en && !/^[\u0600-\u06FF]/.test(en) ? { label: en } : {}) };
  }
  return null;
}

/** Mastered (owner 2026-12-10): "10 consecutive days all correct" — answered on ten days in a row with no wrong
 *  answer (rating 1) on any of them. Then it leaves "to master" for good. */
export const MASTER_DAYS = 10;

export type DayRow = { card_id: string; d: string; n?: number; last?: string; wrong?: number };

/** Each drill's run of days answered all correct: the best it ever had, and the one it is on now (0 after a wrong day). */
export function runsOf(dayRows: DayRow[]): Map<string, { best: number; now: number }> {
  const byCard = new Map<string, DayRow[]>();
  for (const r of dayRows) (byCard.get(r.card_id) ?? byCard.set(r.card_id, []).get(r.card_id)!).push(r);
  const out = new Map<string, { best: number; now: number }>();
  for (const [id, rows] of byCard) {
    rows.sort((x, y) => x.d.localeCompare(y.d));
    let run = 0, best = 0, prev = '';
    for (const r of rows) {
      if ((r.wrong ?? 0) > 0) run = 0;
      else run = prev && daysBetween(r.d, prev) === 1 && run > 0 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = r.d;
    }
    out.set(id, { best, now: run });
  }
  return out;
}

/** A drill's own level: mastered = ten days in a row all correct; known = in review; learning = otherwise. */
export function levelOf(c: Pick<MasteryCard, 'card_state'>, run?: { best: number }): 'mastered' | 'known' | 'learning' {
  if ((run?.best ?? 0) >= MASTER_DAYS) return 'mastered';
  if (c.card_state === 'review') return 'known';
  return 'learning';
}

/** An item is as far as its weakest drill. */
export function itemLevel(levels: string[]): 'mastered' | 'known' | 'learning' {
  if (levels.includes('learning')) return 'learning';
  if (levels.includes('known')) return 'known';
  return 'mastered';
}

/** The concept groups the shelves sit in, in order. */
export const GROUPS = [
  { id: 'lexical', title: 'Lexical', titleAr: 'المُعْجَم' },
  { id: 'verse', title: 'Verse', titleAr: 'الآيَة' },
  { id: 'language', title: 'Grammar & balāgha', titleAr: 'النَّحْوُ وَالبَلَاغَة' },
] as const;
/** The groups tied to a root — Master (?only=<roots>) holds these alone; grammar and balāgha are not about the root
 *  (owner 2026-12-10: "Balāgha and grammar is not linked to root"). */
const ROOT_GROUPS = new Set<string>(['lexical', 'verse']);

const SHELVES: { id: Shelf; group: string; title: string; titleAr: string; tagline: string; icon: string; color: string }[] = [
  { id: 'root', group: 'lexical', title: 'Root', titleAr: 'الجَذْر', icon: 'leaf', color: '#81B29A',
    tagline: 'The root itself — which root a word is from, its forms, its senses, its story' },
  { id: 'words', group: 'lexical', title: 'Word', titleAr: 'الكَلِمَة', icon: 'textformat', color: '#9BC53D',
    tagline: 'The words you met from the root' },
  { id: 'expressions', group: 'lexical', title: 'Expression', titleAr: 'التَّعْبِير', icon: 'text.quote', color: '#B388EB',
    tagline: 'Qurʾānic phrases' },
  { id: 'idioms', group: 'lexical', title: 'Verbal idiom', titleAr: 'التَّعْبِيرُ الفِعْلِيّ', icon: 'link', color: '#F2CC8F',
    tagline: 'A verb and its particle — what they mean together' },
  { id: 'verses', group: 'verse', title: 'Difficult translation', titleAr: 'التَّرْجَمَةُ الصَّعْبَة', icon: 'character.book.closed', color: '#E07A5F',
    tagline: 'Āyāt you translated — the hardest first' },
  { id: 'satellites', group: 'verse', title: 'Satellite / motif', titleAr: 'المَفَاهِيمُ المِحْوَرِيَّة', icon: 'circle.hexagongrid', color: '#7FB7BE',
    tagline: 'Key terms the Qurʾān keeps returning to — Allāh, al-Kitāb, Taqwā, Ṣalāh …' },
  { id: 'grammar', group: 'language', title: 'Grammar', titleAr: 'النَّحْو', icon: 'square.stack.3d.up', color: '#5DA9E9',
    tagline: 'Iʿrāb, word class, sentence parts and structure' },
  { id: 'balagha', group: 'language', title: 'Balāgha', titleAr: 'البَلَاغَة', icon: 'sparkles', color: '#C77DFF',
    tagline: 'The rhetoric of the āyah' },
];

type Lv = 'mastered' | 'known' | 'learning';
interface Acc { key: string; label?: string; root?: string; target?: string; kinds: Set<string>; cards: MasteryCard[]; words: Map<string, MasteryCard[]>; }

const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000);

/** The days in a row up to today (or yesterday, if today is not yet practised). */
export function streakOf(days: string[], today = new Date().toISOString().slice(0, 10)): number {
  const set = new Set(days);
  let d = set.has(today) ? today : new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  let n = 0;
  while (set.has(d)) { n += 1; d = new Date(Date.parse(`${d}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10); }
  return n;
}

/** A verse drill's own Arabic: a build drill's answer tiles only (its distractors are other āyāt's words), else all of it. */
function answerText(c: MasteryCard): string {
  const d = drillOf(c);
  const tokens = Array.isArray(d?.tokens) ? (d!.tokens as unknown[]).map(String) : null;
  const sol = Array.isArray(d?.solution) ? (d!.solution as unknown[]).map(Number) : null;
  if (tokens && sol?.length) return sol.map((i) => tokens[i] ?? '').join(' ');
  return `${c.front_text ?? ''} ${c.extra_json ?? ''}`;
}

const TASHKIL = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
/** Whether a drill belongs to one of these roots: on the roots shelf by its key; an expression or key term when its
 *  own words (stripped of vowels) carry the root's letters in a row (لِيُدْحِضُوا → ليدحضوا ⊃ دحض); a verse when its text does. */
export function ofRoots(c: MasteryCard, p: Placement, roots: string[]): boolean {
  if (p.shelf === 'root') return roots.includes(p.key);
  if (p.shelf === 'words') return !!p.root && roots.includes(p.root);
  // an expression or a key term by its own words (the card's first line), not the āyah around it; a verse by all of it
  const own = p.shelf === 'verses' ? answerText(c)
    : p.shelf === 'satellites' ? (p.label ?? '')
    : p.shelf === 'grammar' || p.shelf === 'balagha' ? (p.target ?? '') : firstLine(c.front_text);
  const text = own.replace(TASHKIL, '').replace(/[ٱأإآ]/g, 'ا');
  return roots.some((r) => text.includes(r));
}

/** The shelves, filled from the practised drills and the days each was answered on. `only` keeps just the drills
 *  of these roots (the Drill screen's Master section: the roots being mastered now); `except` leaves them out
 *  (what was practised before). */
export function masteryOf(cards: MasteryCard[], dayRows: DayRow[], now = new Date(),
                          pick: { only?: string[]; except?: string[]; toMaster?: boolean } = {}) {
  const runs = runsOf(dayRows);
  const daysOf = new Map<string, Set<string>>();
  // how many times each drill was reviewed, and when last (core_srs_review)
  const timesOf = new Map<string, number>(), lastOf = new Map<string, string>();
  for (const r of dayRows) {
    (daysOf.get(r.card_id) ?? daysOf.set(r.card_id, new Set()).get(r.card_id)!).add(r.d);
    timesOf.set(r.card_id, (timesOf.get(r.card_id) ?? 0) + (r.n ?? 1));
    const l = r.last ?? r.d;
    if ((lastOf.get(r.card_id) ?? '') < l) lastOf.set(r.card_id, l);
  }
  const nowIso = now.toISOString();

  const acc = new Map<Shelf, Map<string, Acc>>(SHELVES.map((s) => [s.id, new Map()]));
  const onShelves: MasteryCard[] = [];
  for (const c of cards) {
    const p = place(c);
    if (!p) continue;
    if (pick.only?.length && !ofRoots(c, p, pick.only)) continue;
    if (pick.except?.length && ofRoots(c, p, pick.except)) continue;
    // to master only: a mastered drill is gone ("To master gone")
    if (pick.toMaster && levelOf(c, runs.get(c.id)) === 'mastered') continue;
    onShelves.push(c);
    const shelf = acc.get(p.shelf)!;
    const a: Acc = shelf.get(p.key) ?? { key: p.key, cards: [], words: new Map(), kinds: new Set() };
    a.cards.push(c);
    if (p.label && !a.label) a.label = p.label;
    if (p.root) a.root = p.root;
    if (p.target) a.target = p.target;
    if (p.kind) a.kinds.add(p.kind);
    if (p.word) (a.words.get(p.word) ?? a.words.set(p.word, []).get(p.word)!).push(c);
    shelf.set(p.key, a);
  }

  const stat = (cs: MasteryCard[]) => {
    const days = new Set<string>();
    for (const c of cs) for (const d of daysOf.get(c.id) ?? []) days.add(d);
    const sorted = [...days].sort();
    const last = cs.map((c) => lastOf.get(c.id) ?? '').sort().at(-1) || null;
    return {
      level: itemLevel(cs.map((c) => levelOf(c, runs.get(c.id)))) as Lv,
      // days in a row all correct, as far as its weakest drill has come (of MASTER_DAYS)
      run: Math.min(...cs.map((c) => Math.min(runs.get(c.id)?.now ?? 0, MASTER_DAYS))),
      masterDays: MASTER_DAYS,
      drills: cs.length,
      days: days.size,
      reviews: cs.reduce((n, c) => n + (timesOf.get(c.id) ?? 0), 0),
      lastAt: last,
      lastDay: sorted.at(-1) ?? null,
      // the sūras its drills come from, so the app can filter by sūra
      surahs: [...new Set(cs.map((c) => c.intro_surah).filter((n): n is number => typeof n === 'number' && n > 0))].sort((x, y) => x - y),
      due: cs.filter((c) => !c.next_review_at || c.next_review_at <= nowIso).length,
      lapses: cs.reduce((n, c) => n + (c.lapses ?? 0), 0),
      difficulty: Math.round((cs.reduce((n, c) => n + (c.difficulty ?? 5), 0) / cs.length) * 10) / 10,
    };
  };
  const labelFor = (shelf: Shelf, a: Acc) => {
    if (shelf === 'root') return { label: [...a.key].join(' '), labelAr: a.key };
    if (shelf === 'words') return { label: a.root ? `from ${[...a.root].join(' ')}` : a.key, labelAr: a.key };
    if (shelf === 'grammar' || shelf === 'balagha') {
      const at = a.key.split('|')[0];
      return { label: [at, [...a.kinds].map((k) => KIND_NAME[k] ?? k).join(', ')].filter(Boolean).join(' · '), labelAr: a.target ?? null };
    }
    if (shelf === 'satellites') return { label: a.key.replace(/_/g, ' ').replace(/^./, (x) => x.toUpperCase()), labelAr: a.label ?? null };
    if (shelf === 'verses') return { label: a.label ? `${a.key} · ${a.label}` : a.key, labelAr: null };
    return { label: a.label ?? a.key, labelAr: a.label ?? null };
  };

  const shelves = SHELVES.map((s) => {
    const items = [...acc.get(s.id)!.values()].map((a) => ({
      group: `${s.id}:${a.key}`,
      key: a.key,
      ...labelFor(s.id, a),
      ...stat(a.cards),
      words: s.id === 'root'
        ? [...a.words.entries()].map(([word, cs]) => ({ word, ...stat(cs) })).sort((x, y) => y.drills - x.drills)
        : undefined,
    }));
    // verses: the hardest first (difficulty, then lapses); the rest: the most recently practised first
    // what is still to master first (owner: "Any has to master will on the top"), mastered last; then verses the
    // hardest first, the rest the most recently practised first
    const toMasterFirst = (x: { level: Lv }, y: { level: Lv }) => Number(x.level === 'mastered') - Number(y.level === 'mastered');
    items.sort(s.id === 'verses'
      ? (x, y) => toMasterFirst(x, y) || y.difficulty - x.difficulty || y.lapses - x.lapses
      : (x, y) => toMasterFirst(x, y) || (y.lastDay ?? '').localeCompare(x.lastDay ?? '') || y.drills - x.drills);
    const count = (lv: Lv) => items.filter((i) => i.level === lv).length;
    return { ...s, items, total: items.length, mastered: count('mastered'), known: count('known'), learning: count('learning') };
  });

  const allDays = new Set<string>();
  for (const c of onShelves) for (const d of daysOf.get(c.id) ?? []) allDays.add(d);
  const sorted = [...allDays].sort();
  return {
    summary: {
      days: allDays.size,
      streak: streakOf(sorted, nowIso.slice(0, 10)),
      since: sorted[0] ?? null,
      sinceDays: sorted[0] ? daysBetween(nowIso.slice(0, 10), sorted[0]) + 1 : 0,
      items: shelves.reduce((n, s) => n + s.total, 0),
      reviews: onShelves.reduce((n, c) => n + (timesOf.get(c.id) ?? 0), 0),
      mastered: shelves.reduce((n, s) => n + s.mastered, 0),
      drills: onShelves.length,
    },
    // Master (only these roots): the root-tied groups alone; what was practised before keeps every group
    groups: pick.only?.length ? GROUPS.filter((g) => ROOT_GROUPS.has(g.id)) : GROUPS,
    shelves: pick.only?.length ? shelves.filter((s) => ROOT_GROUPS.has(s.group)) : shelves,
  };
}

/** Drills still to master, counted by their kind — the part after the module in the ref (QR:vocab:… → vocab). */
export function toMasterKinds(cards: MasteryCard[], runs: Map<string, { best: number }>, module: string): Record<string, number> {
  const out: Record<string, number> = {};
  const pre = `${module}:`;
  for (const c of cards) {
    if (!c.resource_ref?.startsWith(pre) || levelOf(c, runs.get(c.id)) === 'mastered') continue;
    const kind = c.resource_ref.slice(pre.length).split(':')[0];
    if (kind) out[kind] = (out[kind] ?? 0) + 1;
  }
  return out;
}
