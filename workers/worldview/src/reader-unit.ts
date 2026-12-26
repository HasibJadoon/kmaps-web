// A book's chapter or an article as the app's one reader reads it (kmaps-ios KMReader, docs/one-reader.md): the head, and
// the body in reader markdown — `##` where a section opens, and every passage a ```say block of timed prose: its
// paragraphs, its recording, and when each sentence and each word is said (owner, 2026-12-26: "this should open in
// reader and word slider along the audio").

export interface SayPassage {
  id: string; cite: string; kind: string; prose?: boolean; rtl?: boolean; en?: string | null;
  heading?: { title: string; summary?: string | null };
  lines: Array<{ t: string }>;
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

/** English prose with no original beside it (an article, a study) is read in the one reader. */
export function readsInReader(u: { video?: unknown; passages: SayPassage[] }): boolean {
  const text = u.passages.filter((p) => p.kind !== 'heading' && p.kind !== 'note');
  return !u.video && text.length > 0 && text.every((p) => p.prose === true && p.rtl !== true && !p.en);
}

/** One passage's block. Word times are sent only when there is one for every word of the text: a count that differs
 *  would light the wrong word, so the sentence is lit alone. */
export function sayBlock(p: SayPassage): string {
  const paras = p.lines.map((l) => l.t.trim()).filter(Boolean);
  const total = paras.reduce((n, t) => n + count(t), 0);
  const v = p.voices?.en ?? null;
  let first = 0;
  const sentences = (v?.sentences ?? []).map((s) => { const row = [s.s, s.e, first]; first += count(s.t); return row; });
  const whole = first === total;
  const say = {
    id: p.id, cite: p.cite, paras,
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
    else body.push(sayBlock(p));
  }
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
    more: u.next_from != null ? { title: u.title, module: 'wv', path: `${READER_PATH}${encodeURIComponent(u.id)}?from=${u.next_from}` } : null,
  };
}

/** A later window of the same reading: its passages only — the head is already on the page. */
export function readerWindow(u: SayUnit) {
  return readerUnit({ ...u, about: {} });
}
