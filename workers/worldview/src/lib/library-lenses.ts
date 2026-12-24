// The Library as shelves: every stored work, grouped five ways — by domain, century, thinker, type and tradition. Each
// lens covers every work (one with no domain, author or tradition sits on that lens's last shelf), so nothing on file is
// left off a shelf; a work of several domains or traditions stands on each of theirs (lib/domains.ts). Groups name their works by position in the `sources` list sent with them, which
// keeps the one answer small. The app draws the shelves; all grouping, naming and ordering is done here.
import { centuryOf, centuryTitle } from './thinker-lenses';
import { byDomainOrder, domainName, domainsOf } from './domains';
import { sourceTypePlural } from './value-labels';
import { PERSON_SECTION, SECTION_ORDER } from '../routes/atlas';

export interface LibraryWork {
  id: string; title: string; source_type: string | null; source_domain: string | null;
  tradition_id: string | null; person_ref: string | null; author: string | null; author_ar?: string | null;
  published_year: number | null;
  /** The century of a work with no year (meta_json.century; negative = BC) — never a made-up year. */
  century?: number | null;
  /** meta_json.domains and meta_json.traditions: JSON lists, the main one first; null when it has only its column. */
  domains?: string | null; traditions?: string | null;
}
export interface Named { id: string; title: string; title_ar: string | null; sort?: number | null }
export interface Person { id: string; name: string; name_ar: string | null; person_type: string | null; years: string | null }

export interface LibraryShelf {
  key: string; title: string; title_ar: string | null; section: string | null; line: string | null;
  count: number; person_ref: string | null; preview: string[]; idx: number[];
}
export interface LibraryLens { key: string; title: string; groups: LibraryShelf[] }

const startCase = (v: string) => v.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

function shelves(works: LibraryWork[], keyOf: (w: LibraryWork) => string | string[] | null,
                 name: (key: string, first: LibraryWork) => Omit<LibraryShelf, 'key' | 'count' | 'preview' | 'idx'>,
                 rest: Omit<LibraryShelf, 'key' | 'count' | 'preview' | 'idx'>,
                 order: (a: LibraryShelf, b: LibraryShelf) => number): LibraryShelf[] {
  const by = new Map<string, number[]>();
  const none: number[] = [];
  works.forEach((w, i) => {
    const keys = [keyOf(w) ?? []].flat();
    if (!keys.length) { none.push(i); return; }
    for (const k of new Set(keys)) { const list = by.get(k); if (list) list.push(i); else by.set(k, [i]); }
  });
  const made = (key: string, idx: number[], meta: Omit<LibraryShelf, 'key' | 'count' | 'preview' | 'idx'>): LibraryShelf => {
    // newest first inside a shelf, undated last, then by title
    const sorted = [...idx].sort((a, b) => (works[b].published_year ?? -1e9) - (works[a].published_year ?? -1e9)
      || works[a].title.localeCompare(works[b].title));
    return { key, ...meta, count: sorted.length, preview: sorted.slice(0, 3).map((i) => works[i].title), idx: sorted };
  };
  const out = [...by.entries()].map(([k, idx]) => made(k, idx, name(k, works[idx[0]]))).sort(order);
  if (none.length) out.push(made('_none', none, rest));
  return out;
}

const byCount = (a: LibraryShelf, b: LibraryShelf) => b.count - a.count || a.title.localeCompare(b.title);

export function libraryLenses(works: LibraryWork[], fields: Named[], traditions: Named[], people: Person[]): LibraryLens[] {
  const field = new Map(fields.map((f) => [f.id, f]));
  const trad = new Map(traditions.map((t) => [t.id, t]));
  const person = new Map(people.map((p) => [p.id, p]));
  const blank = { title_ar: null, section: null, line: null, person_ref: null };

  const type = shelves(works, (w) => w.source_type,
    (k) => ({ ...blank, title: sourceTypePlural(k) }), { ...blank, title: 'Other sources' }, byCount);

  void field;
  // by what the work is about: every domain it carries; the maker's own only where the work names none
  const domainLens = shelves(works,
    (w) => domainsOf(w.domains, w.source_domain, person.get(w.person_ref ?? '')?.person_type),
    (k) => ({ ...blank, title: domainName(k).title, title_ar: domainName(k).title_ar }), { ...blank, title: 'Others' },
    (a, b) => byDomainOrder(a.key, b.key));

  // an author is the person row where the work names one, else the name the work carries
  const authorKey = (w: LibraryWork) => w.person_ref ?? (w.author ? `name:${w.author.trim().toLowerCase()}` : null);
  const author = shelves(works, authorKey, (k, w) => {
    const p = person.get(k);
    return {
      title: p?.name ?? w.author ?? startCase(k.replace(/^PN:/, '')),
      title_ar: p?.name_ar ?? w.author_ar ?? null,
      section: PERSON_SECTION[p?.person_type ?? ''] ?? 'Others',
      line: p?.years ?? null,
      person_ref: p ? k : null,
    };
  }, { ...blank, title: 'Author not named', section: 'Others' },
  (a, b) => SECTION_ORDER.indexOf(a.section ?? 'Others') - SECTION_ORDER.indexOf(b.section ?? 'Others')
    || b.count - a.count || a.title.localeCompare(b.title));

  // a work's tradition, and any other it stands in or speaks to (a Muslim reading of liberalism stands in both)
  const traditionsOf = (w: LibraryWork) => {
    let more: unknown = [];
    try { more = JSON.parse(w.traditions ?? '[]'); } catch { /* its own alone */ }
    return [w.tradition_id, ...(Array.isArray(more) ? more.map(String) : [])].filter((t): t is string => !!t);
  };
  const tradition = shelves(works, traditionsOf,
    (k) => ({ ...blank, title: trad.get(k)?.title ?? startCase(k.replace(/^wv-tradition-/, '')), title_ar: trad.get(k)?.title_ar ?? null }),
    { ...blank, title: 'No tradition named' }, byCount);

  // by century: its year's century, else the century the record gives it; oldest first, the undated last
  const centuryLens = shelves(works,
    (w) => { const c = w.published_year != null && w.published_year !== 0 ? centuryOf(w.published_year) : w.century ?? null;
             return c == null ? null : String(c); },
    (k) => { const c = Number(k);
             return { ...blank, title: centuryTitle(c), line: c > 0 ? `${(c - 1) * 100 + 1}–${c * 100}` : `${-c * 100}–${(-c - 1) * 100 + 1} BC` }; },
    { ...blank, title: 'Undated' }, (a, b) => Number(a.key) - Number(b.key));

  return [
    { key: 'domain', title: 'By domain', groups: domainLens },
    { key: 'century', title: 'By century', groups: centuryLens },
    { key: 'author', title: 'By thinker', groups: author },
    { key: 'type', title: 'By type', groups: type },
    { key: 'tradition', title: 'By tradition', groups: tradition },
  ];
}
