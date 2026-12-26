// A book's chapter or an article as the app's one reader reads it (kmaps-ios KMReader, docs/one-reader.md): the head, and
// the body in reader markdown — `##` where a section opens, and every passage a ```say block of timed prose: its
// paragraphs, its recording, and when each sentence and each word is said (owner, 2026-12-26: "this should open in
// reader and word slider along the audio").

export interface SayPassage {
  id: string; cite: string; kind: string; prose?: boolean; rtl?: boolean; en?: string | null;
  heading?: { title: string; summary?: string | null };
  lang?: string | null; flow?: boolean;
  lines: Array<{ t: string; n?: string | number }>;
  voices?: { en: { path: string; duration: number; reader?: string | null;
                   sentences?: Array<{ t: string; s: number; e: number }>; words?: number[][] | null } | null };
}

export interface SayUnit {
  id: string; work: string; title: string; about?: unknown; video?: unknown;
  prev?: unknown; next?: unknown; total?: number; next_from?: number | null; span?: string;
  passages: SayPassage[];
}

export const READER_PATH = 'reader/unit/';
const count = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** Every text is read in the one reader (owner, 2026-12-26: "all pages rendered on reader"): English alone as timed
 *  prose, an original (Arabic prose, a ḥadīth, verse line by line) as an ```orig block with its English in a lane.
 *  A talk with its video keeps its own page: its clock is the video's. */
export function readsInReader(u: { video?: unknown; passages: SayPassage[] }): boolean {
  return !u.video && u.passages.some((p) => p.kind !== 'heading' && p.kind !== 'note');
}

/** A passage that is an original: it has an English beside it, or is not English prose itself. */
const paired = (p: SayPassage) => p.kind !== 'heading' && p.kind !== 'note' && (!!p.en || p.rtl === true || p.prose !== true);
const enParas = (p: SayPassage) => String(p.en ?? '').split(/\n+/).map((t) => t.trim()).filter(Boolean);

/** An original with its English: the original's lines in an ```orig block (verse keeps a line to a line, with its
 *  numbers), then the English in its lane — as timed prose where it is recorded. */
export function pairedBlocks(p: SayPassage): string[] {
  const lines = p.lines.filter((l) => l.t.trim()).map((l) => [String(l.n ?? ''), l.t.trim()]);
  const orig = { id: p.id, cite: p.cite, rtl: p.rtl === true, lang: p.lang ?? null, verse: p.prose !== true && !p.flow, lines };
  const out = ['```orig\n' + JSON.stringify(orig) + '\n```'];
  const en = enParas(p);
  if (p.voices?.en && en.length) out.push(sayBlock(p, en, 'en'));
  else out.push(...en.map((t) => `@en ${t.replace(/\s+/g, ' ')}`));
  return out;
}

/** One passage's block. Word times are sent only when there is one for every word of the text: a count that differs
 *  would light the wrong word, so the sentence is lit alone. */
export function sayBlock(p: SayPassage, text?: string[], lane?: string): string {
  const paras = text ?? p.lines.map((l) => l.t.trim()).filter(Boolean);
  const total = paras.reduce((n, t) => n + count(t), 0);
  const v = p.voices?.en ?? null;
  let first = 0;
  const sentences = (v?.sentences ?? []).map((s) => { const row = [s.s, s.e, first]; first += count(s.t); return row; });
  const whole = first === total;
  const say = {
    id: p.id, cite: p.cite, paras, ...(lane ? { lane } : {}),
    ...(v ? {
      audio: `/api/wv/${v.path}`, seconds: v.duration, reader: v.reader ?? null,
      sentences: whole ? sentences : sentences.map(([s, e]) => [s, e]),
      words: whole && v.words?.length === total ? v.words : null,
    } : {}),
  };
  return '```say\n' + JSON.stringify(say) + '\n```';
}

export function readerUnit(u: SayUnit) {
  const about = (u.about ?? {}) as { facts?: string[]; summary?: string; source?: { label?: string; url?: string } };
  const body: string[] = [];
  if (!u.passages.length) return null;
  if (about.summary) body.push(`> ${about.summary}`);
  if (about.source?.url) body.push(`[${about.source.label ?? about.source.url}](${about.source.url})`);
  for (const p of u.passages) {
    if (p.kind === 'heading') body.push(`## ${p.heading?.title ?? p.lines[0]?.t ?? ''}`, ...(p.heading?.summary ? [p.heading.summary] : []));
    else if (p.kind === 'note') body.push(`> ${p.lines.map((l) => l.t).join(' ')}`);
    else if (paired(p)) body.push(...pairedBlocks(p));
    else body.push(sayBlock(p));
  }
  const both = u.passages.some((p) => paired(p) && enParas(p).length > 0);
  const at = (x: unknown) => {
    const r = x as { id?: string; title?: string } | null | undefined;
    return r?.id ? { title: r.title ?? '', module: 'wv', path: `${READER_PATH}${encodeURIComponent(r.id)}` } : null;
  };
  const words = u.passages.reduce((n, p) => n + p.lines.reduce((m, l) => m + count(l.t), 0), 0);
  return {
    docId: u.id, slug: null, title: u.title, titleAr: null, kicker: u.work === u.title ? null : u.work, badge: null,
    facts: [u.span, ...(about.facts ?? [])].filter(Boolean), tags: [], minutes: Math.max(1, Math.round(words / 200)),
    body: body.join('\n\n'), marks: { ref: `WVC:${u.id}`, domain: 'worldview' }, cite: `${u.work}${u.work === u.title ? '' : ` · ${u.title}`}`,
    prev: at(u.prev), next: at(u.next),
    // the English beside the original is a lane the reader can turn on, or read alone
    ...(both ? { lanes: ['en'], lanesAlone: true } : {}),
    more: u.next_from != null ? { title: u.title, module: 'wv', path: `${READER_PATH}${encodeURIComponent(u.id)}?from=${u.next_from}` } : null,
  };
}

/** A later window of the same reading: its passages only — the head is already on the page. */
export function readerWindow(u: SayUnit) {
  return readerUnit({ ...u, about: {} });
}
