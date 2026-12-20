// The Thinkers as shelves: every person on file, grouped two ways — by century (of their death, else their birth;
// the undated on the last shelf) and by domain (their kind of work, gathered into broad domains). Each lens puts
// every person on exactly one shelf. The years and the bio are shaped here for reading — "c. 570–475 BC", plain text,
// never raw markdown — so the app only draws them.

export interface ThinkerRow {
  id: string; name: string; name_ar: string | null; person_type: string | null;
  birth_year: number | null; death_year: number | null; nationality: string | null; bio_md: string | null;
  /** Kept when no year is known (Homer, Diogenes Laertius): the century they lived in, and how to say it. */
  century?: number | null; era?: string | null;
}
export interface ThinkerCard {
  id: string; name: string; name_ar: string | null; kind: string | null; years: string | null; place: string | null;
  bio: string | null;
}
export interface ThinkerShelf {
  key: string; title: string; title_ar: string | null; section: string | null; line: string | null;
  count: number; person_ref: string | null; preview: string[]; idx: number[];
}
export interface ThinkerLens { key: string; title: string; groups: ThinkerShelf[] }

// A person's kind, gathered into the domain it works in.
export const DOMAIN: Record<string, string> = {
  philosopher: 'Philosophy',
  theologian: 'Religion & theology', imam: 'Religion & theology', rabbi: 'Religion & theology',
  patriarch: 'Religion & theology', abbot: 'Religion & theology', religious_leader: 'Religion & theology',
  missionary: 'Religion & theology', convert: 'Religion & theology', reformer: 'Religion & theology',
  scholar: 'Scholarship & law',
  historian: 'History',
  orientalist: 'Orientalism',
  writer: 'Literature', poet: 'Literature', essayist: 'Literature', translator: 'Literature',
  figure: 'Public life',
  teacher: 'Scholarship & law',
  artist: 'Art & film', director: 'Art & film',
  body: 'Councils & bodies', channel: 'Channels',
};
export const DOMAIN_ORDER = ['Philosophy', 'Religion & theology', 'Scholarship & law', 'History', 'Literature', 'Orientalism', 'Public life', 'Art & film', 'Councils & bodies', 'Channels', 'Others'];

const startCase = (v: string) => v.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
const ordinal = (n: number) => `${n}${[11, 12, 13].includes(n % 100) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

/** The century a year falls in: 1 = 1–100 CE, -1 = 100–1 BC (there is no year 0). */
export const centuryOf = (y: number) => (y > 0 ? Math.ceil(y / 100) : -Math.ceil(-y / 100));
export const centuryTitle = (c: number) => (c > 0 ? `${ordinal(c)} century` : `${ordinal(-c)} century BC`);

/** "c. 570–475 BC", "20 BC – 50 CE", "675–749", "d. 860", "b. 1910". BC years are stored negative. */
export function yearsLabel(b: number | null, d: number | null): string | null {
  const one = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);
  if (b == null && d == null) return null;
  if (b == null) return `d. ${one(d!)}`;
  if (d == null) return `b. ${one(b)}`;
  if (b < 0 && d < 0) return `c. ${-b}–${-d} BC`;
  if (b < 0 && d > 0) return `${-b} BC – ${d} CE`;
  return `${b}–${d}`;
}

/** Markdown read as plain text: emphasis marks, links, headings and code ticks gone; one paragraph. */
export function plainText(md: string | null): string | null {
  if (!md) return null;
  const t = md
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__)(.+?)\1/g, '$2')
    .replace(/(^|[^\w*])[*_]([^*_\n]+)[*_](?=[^\w*]|$)/g, '$1$2')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return t || null;
}

export function thinkerCard(p: ThinkerRow): ThinkerCard {
  return { id: p.id, name: p.name, name_ar: p.name_ar, kind: p.person_type ? startCase(p.person_type) : null,
           years: yearsLabel(p.birth_year, p.death_year) ?? p.era ?? null, place: p.nationality, bio: plainText(p.bio_md) };
}

const when = (p: ThinkerRow) => p.death_year ?? p.birth_year;

function shelves(people: ThinkerRow[], keyOf: (p: ThinkerRow) => string | null,
                 meta: (key: string) => { title: string; line: string | null }, rest: string,
                 order: (a: string, b: string) => number): ThinkerShelf[] {
  const by = new Map<string, number[]>(); const none: number[] = [];
  people.forEach((p, i) => { const k = keyOf(p); if (!k) none.push(i); else (by.get(k) ?? by.set(k, []).get(k)!).push(i); });
  const made = (key: string, idx: number[], m: { title: string; line: string | null }): ThinkerShelf => {
    // oldest first inside a shelf, then by name
    const sorted = [...idx].sort((a, b) => (when(people[a]) ?? 1e9) - (when(people[b]) ?? 1e9) || people[a].name.localeCompare(people[b].name));
    return { key, title: m.title, title_ar: null, section: null, line: m.line, count: sorted.length, person_ref: null,
             preview: sorted.slice(0, 3).map((i) => people[i].name), idx: sorted };
  };
  const out = [...by.keys()].sort(order).map((k) => made(k, by.get(k)!, meta(k)));
  if (none.length) out.push(made('_none', none, { title: rest, line: null }));
  return out;
}

export function thinkerLenses(people: ThinkerRow[]): ThinkerLens[] {
  const century = shelves(people, (p) => { const y = when(p); return y != null ? String(centuryOf(y)) : p.century ? String(p.century) : null; },
    (k) => { const c = Number(k); const from = c > 0 ? (c - 1) * 100 + 1 : -c * 100; const to = c > 0 ? c * 100 : (-c - 1) * 100 + 1;
             return { title: centuryTitle(c), line: c > 0 ? `${from}–${to}` : `${from}–${to} BC` }; },
    'Undated', (a, b) => Number(a) - Number(b));
  const domain = shelves(people, (p) => DOMAIN[p.person_type ?? ''] ?? 'Others',
    (k) => ({ title: k, line: null }), 'Others',
    (a, b) => DOMAIN_ORDER.indexOf(a) - DOMAIN_ORDER.indexOf(b));
  return [
    { key: 'century', title: 'By century', groups: century },
    { key: 'domain', title: 'By domain', groups: domain },
  ];
}
