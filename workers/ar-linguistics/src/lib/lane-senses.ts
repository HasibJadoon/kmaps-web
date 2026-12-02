// Lane's article on a root, read as each form's range of meaning (owner, 2026-12-02: "check Lane gives a good range of
// meanings"): Lane heads each verb form with its number ("1. كتب", "2. كتّب" … the forms I–X) and each noun with the
// word itself, then gives its senses lettered A, A2, B, B2 … Each sense here is its label, the Arabic phrase Lane opens
// it with (the use, often with its particle — كَتَبَ عَلَيْهِ), and Lane's own English, cut to its first gloss.

export type LaneBlock = { block_type: string; text_plain: string | null };
export type LaneSense = { label: string; ar: string | null; en: string };
export type LaneSection = { form: number | null; head: string; senses: LaneSense[] };

const AR = /[؀-ۿ]/;
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
export const laneRoman = (n: number | null) => (n && ROMAN[n]) || null;

/// Lane's English for a sense: the Arabic, his sources "(Ṣ, Ḳ)", "aor." and "inf. n." notes and the marks set aside,
/// cut at the end of the first gloss.
export function laneEnglish(t: string): string {
  let s = t
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\((?:[^()]|\([^()]*\))*\)/g, ' ')                     // (Ṣ, Ḳ) · (TA, from a trad.)
    .replace(/\baor\.\s*[^,;:]*[,;:]?/g, ' ')
    .replace(/\binf\.\s*ns?\.\s*[^,;:]*(?:\s+and\s+[^,;:]*)*[,;:]?/g, ' ')
    .replace(/\bq\.\s*v\./g, ' ')
    .replace(/[↓‡†＝―]/g, ' ')
    .split(/\s+/).filter((w) => w && !AR.test(w)).join(' ')
    .replace(/\s+([,;:.])/g, '$1').replace(/^[\s,;:.]+/, '').replace(/([,;:])\1+/g, '$1').replace(/\[\s*\]/g, ' ')
    .replace(/\s+/g, ' ').trim();
  // a note on the verbal nouns or the first person comes first in some senses: the gloss starts at "He …", "It …"
  s = s.replace(/^\W*(signifies|signify)(\s+also)?\s+/i, '');
  // Lane's lead-ins before the gloss: "one says, … meaning", "you say", "and", "or" — the gloss after them
  s = s.replace(/^(?:\W*(?:one says|you say|they say|it is said|and|or|also)\b[,;:]?\s*)+(?:meaning\s+)?/i, '').replace(/^meaning\s+/i, '');
  if (!/^(He|She|It|They|I|One|The|A|An|Any)\b/.test(s)) {
    const g = s.search(/\b(He|She|It|They|One)[\s,]+[a-z]/);
    // only past a note on the word's grammar (its verbal nouns, its first person, its origin) — never past a gloss
    if (g > 0 && /(first|inf\.|anomal|original|pers\.|syn\.|accord|aor|said|termed)/i.test(s.slice(0, g))) s = s.slice(g);
  }
  s = s.replace(/^(signifies|signify)(\s+also)?\s+/i, '').replace(/\s*\[[^\]]*$/, '').replace(/[\[\]]/g, '')
       .replace(/(,?\s*as also( and)?)+\s*$/i, '').replace(/\s+/g, ' ').trim();
  // the first gloss: to the first full stop after a few words, at most ~140 letters
  const stop = s.search(/[.:](\s|$)/);
  if (stop > 12) s = s.slice(0, stop);
  if (s.length > 140) s = `${s.slice(0, 139).replace(/\s+\S*$/, '')}…`;
  return s.replace(/^(and|or|also|hence|ex)\b[,.]?\s*/i, '').replace(/^[\s,;:]+|[\s,;:.]+$/g, '');
}

/// The Arabic phrase a sense opens with — the use Lane is glossing (كَتَبَ عَلَيْهِ كَذَا), its marks set aside.
function laneUse(t: string): string | null {
  const words = t.replace(/\{[^}]*\}/g, ' ').replace(/[↓‡†]/g, ' ').split(/\s+/);
  const out: string[] = [];
  for (const w of words) {
    if (AR.test(w)) { const c = w.replace(/[,;:.()\[\]]/g, ''); if (c && !/^ـ/.test(c)) out.push(c); }
    else if (out.length) break;
  }
  return out.length ? out.slice(0, 5).join(' ') : null;
}

export function laneSections(blocks: LaneBlock[]): LaneSection[] {
  const out: LaneSection[] = [];
  let cur: LaneSection | null = null;
  for (const b of blocks) {
    const t = (b.text_plain ?? '').trim();
    if (!t) continue;
    if (b.block_type === 'entry_header') {
      const m = t.match(/^(\d+)\.\s*(.*)$/);
      cur = { form: m ? Number(m[1]) : null, head: (m ? m[2] : t).trim(), senses: [] };
      out.push(cur);
      continue;
    }
    if (!cur || b.block_type !== 'definition') continue;
    const lm = t.match(/^[＝―]\s*([A-Z]\d*)\.\s*/);
    const label = lm ? lm[1] : (cur.senses.length ? '' : 'A');
    const body = lm ? t.slice(lm[0].length) : t;
    if (/^see\b/i.test(body.replace(/^[^A-Za-z]*/, ''))) continue;   // a cross-reference, not a sense
    const en = laneEnglish(body);
    // cross-references and grammar stubs are not senses: "see …", "dim. of", "the fem. is", "is also said of"
    if (!en || en.length < 6 || /^(see|dim\.|the fem\.|fem\.|pl\.|is also said|accord\.|syn\.|expl\.)/i.test(en)) continue;
    cur.senses.push({ label: label || String(cur.senses.length + 1), ar: laneUse(body), en });
  }
  return out.filter((s) => s.senses.length);
}
