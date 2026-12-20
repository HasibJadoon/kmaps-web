// A person's works, all of them: what they wrote as the record of their life keeps it (wv_people.meta_json.works —
// books, treatises, poems, lost works known by title) merged with what the Worldview library holds by them. A work the
// library holds carries its source, so its card opens it; the rest are cards that name the work and where it stands.
// One list, oldest first, no work twice.

export interface WorkNote { title: string; title_ar?: string | null; year?: number | null; kind?: string | null; note?: string | null }
export interface LibrarySource { id: string; title: string; title_ar?: string | null; published_year?: number | null;
  source_type?: string | null; source_type_label?: string | null; [k: string]: unknown }
export interface PersonWork {
  title: string; title_ar: string | null; year: number | null; year_label: string | null; kind: string | null;
  note: string | null; source: LibrarySource | null;
  /** Where it is read in the arcs (video + script, or the text): opens there. */
  reader_unit?: string | null;
}

/** Titles compared as words only: case, marks, articles and punctuation gone. */
export const foldTitle = (t: string | null | undefined) => String(t ?? '')
  .normalize('NFD').replace(/[\u0300-\u036f\u02bf\u02be'’ʿʾ]/g, '').toLowerCase()
  .replace(/\b(the|a|an|al|el|le|la|les|de|of|kitab)\b/g, ' ').replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim();

/** The same work: the same title, or the same main title (before a subtitle or an edition note) — never one title
 *  merely starting another ("Orientalism" is not "Orientalism Reconsidered"). */
const mainTitle = (t: string | null | undefined) => foldTitle(String(t ?? '').split(/[:(\[]|\s[–—-]\s/)[0]);
const sameTitle = (a: string, b: string) => {
  const fa = foldTitle(a), fb = foldTitle(b);
  if (!fa || !fb) return false;
  return fa === fb || (mainTitle(a).length >= 4 && mainTitle(a) === mainTitle(b));
};
/** Every name a title carries: itself, and each half of a two-script title ("الطرق الحكمية — al-Ṭuruq al-Ḥukmiyya"). */
const names = (...ts: (string | null | undefined)[]) =>
  ts.filter((t): t is string => !!t?.trim()).flatMap((t) => [t, ...t.split(/\s[–—]\s/).filter((x) => x !== t)]);
const sameWork = (w: WorkNote, s: LibrarySource) => {
  const ws = names(w.title, w.title_ar), ss = names(s.title, s.title_ar);
  return ws.some((a) => ss.some((b) => sameTitle(a, b)));
};

const yearLabel = (y: number | null) => (y == null ? null : y < 0 ? `${-y} BC` : `${y}`);

export function personWorks(notes: WorkNote[], held: LibrarySource[]): PersonWork[] {
  const used = new Set<string>();
  const out: PersonWork[] = notes.filter((w) => w?.title).map((w) => {
    const src = held.find((s) => !used.has(s.id) && sameWork(w, s)) ?? null;
    if (src) used.add(src.id);
    const year = w.year ?? src?.published_year ?? null;
    return { title: w.title, title_ar: w.title_ar ?? src?.title_ar ?? null, year, year_label: yearLabel(year),
             kind: w.kind ?? null, note: w.note ?? null, source: src };
  });
  for (const s of held) {
    if (used.has(s.id)) continue;
    const year = s.published_year ?? null;
    out.push({ title: s.title, title_ar: s.title_ar ?? null, year, year_label: yearLabel(year),
               kind: s.source_type_label ?? s.source_type ?? null, note: null, source: s });
  }
  return out.sort((a, b) => (a.year ?? 1e9) - (b.year ?? 1e9) || a.title.localeCompare(b.title));
}
