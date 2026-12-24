// The domains the Library, Podcasts & videos and the Thinkers are shelved by — one list for all three. A work or a
// person can stand in several (owner 2026-12-25: "some are multi domain"): meta_json.domains lists them, the main one
// first; without it a work goes by its source_domain, and either by the kind of person behind it.

export const DOMAINS: Array<{ key: string; title: string; title_ar: string }> = [
  { key: 'religious', title: 'Religion & theology', title_ar: 'الدين والعقيدة' },
  { key: 'scriptural', title: 'Qurʾān, ḥadīth & scripture', title_ar: 'القرآن والحديث والكتب' },
  { key: 'legal', title: 'Law & sharīʿa', title_ar: 'الشريعة والقانون' },
  { key: 'ethical', title: 'Ethics & the soul', title_ar: 'الأخلاق والتزكية' },
  { key: 'political', title: 'Political thought', title_ar: 'الفكر السياسي' },
  { key: 'philosophical', title: 'Philosophy', title_ar: 'الفلسفة' },
  { key: 'modernity', title: 'Secularism & modernity', title_ar: 'العلمانية والحداثة' },
  { key: 'colonialism', title: 'Empire & colonialism', title_ar: 'الاستعمار' },
  { key: 'orientalism', title: 'Orientalism', title_ar: 'الاستشراق' },
  { key: 'historical', title: 'History', title_ar: 'التاريخ' },
  { key: 'sociological', title: 'Society & economy', title_ar: 'المجتمع والاقتصاد' },
  { key: 'literary', title: 'Literature & poetry', title_ar: 'الأدب والشعر' },
  { key: 'linguistic', title: 'Language', title_ar: 'اللغة' },
  { key: 'art', title: 'Art & film', title_ar: 'الفن والسينما' },
];
const AT = new Map(DOMAINS.map((d, i) => [d.key, i]));
export const domainName = (key: string) => DOMAINS[AT.get(key) ?? -1] ?? { key, title: 'Others', title_ar: null };
export const byDomainOrder = (a: string, b: string) => (AT.get(a) ?? 99) - (AT.get(b) ?? 99);

/** Older names for a field, read as the domain they mean. */
const ALIAS: Record<string, string> = { theology: 'religious', theological: 'religious' };

/** Where a person stands when nothing says: by their kind of work. */
const BY_KIND: Record<string, string> = {
  philosopher: 'philosophical', thinker: 'philosophical',
  theologian: 'religious', imam: 'religious', rabbi: 'religious', patriarch: 'religious', abbot: 'religious',
  religious_leader: 'religious', missionary: 'religious', convert: 'religious', reformer: 'religious', scholar: 'religious',
  historian: 'historical', orientalist: 'orientalism', figure: 'political',
  writer: 'literary', author: 'literary', poet: 'literary', essayist: 'literary', translator: 'literary',
  artist: 'art', director: 'art',
};

/** The domains of a work or person: those written on it (a JSON list), else its field, else its maker's kind. */
export function domainsOf(list: string | null | undefined, field: string | null | undefined, kind: string | null | undefined): string[] {
  let said: unknown = null;
  try { said = list ? JSON.parse(list) : null; } catch { /* not a list: go by the field */ }
  const known = (Array.isArray(said) ? said : []).map((d) => ALIAS[String(d)] ?? String(d)).filter((d) => AT.has(d));
  if (known.length) return [...new Set(known)];
  const one = ALIAS[field ?? ''] ?? field ?? '';
  if (AT.has(one)) return [one];
  const k = BY_KIND[kind ?? ''];
  return k ? [k] : [];
}
