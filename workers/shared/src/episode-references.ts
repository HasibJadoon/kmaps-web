// An episode's references as a hub (owner 2026-12-16: "a hub where different resources live — docs, podcasts, videos
// like YouTube — only what is relevant to the episode; any source, not just docs").
//
// What belongs: only what is filed to the episode — the sources its pages point to (wv_note_relations, target_type
// 'source'), the sources its clips are cut from (wv_source_units unit_type 'clip', meta.episode), and the sources that
// name it (wv_sources meta.episodes) — and the episode's own pages ("Our docs"). Nothing else in the library.
// Why it is here, for this episode: the source's meta.uses[<episode>] (one line), else its creator.
// All shaping happens here; the app only draws sections and cards.

export interface RefSourceRow {
  id: string; title: string; source_type: string; url: string | null; published_year: number | null;
  meta_json: string | null; role: string | null; clips: number;
  /** Its talk in the library, when its script is loaded (a wv_corpus_units id): it opens in the talk reader. */
  talk?: string | null;
  /** The clips of it this episode plays (wv_source_units unit_type 'clip'), in order. */
  clip_list?: RefClip[];
}
/** One clip, as the hub plays it: a stretch of a YouTube video. */
export interface RefClip { key: string | null; title: string; use: string | null; youtube: string; start: number; end: number; seconds: number }
/** A clip unit's row, as read from D1. */
export interface RefClipRow { source_id: string; title: string; meta_json: string | null }
export interface RefPageRow { id: string; title: string; key: string | null; subtitle: string | null; icon: string | null; kind: string | null; seq: number; minutes: number; link: string
  /** A recorded discussion's data (its page's meta.discussion, scripts/studio/master_flow.py discussion()). */
  discussion?: unknown }

/** A moment in a talk: its second and how it reads ("12:05"). */
export interface TalkAt { at: number; label: string }
export interface TalkPoint { id: string; text: string; said: boolean; at: TalkAt | null }
export interface TalkIssue { kind: 'fix' | 'drift'; label: string; text: string; at: TalkAt | null }
export interface TalkArgument {
  n: string; title: string; who: string; ask: string; from: number; to: number; span: string;
  status: string; status_label: string; said: string; points: TalkPoint[]; issues: TalkIssue[]; tally: string;
}
export interface TalkOff { from: number; to: number | null; span: string; topic: string }
/** A recorded discussion as the hub plays it: the recording (R2), each argument from–to, the stretches off the plan. */
/** Claude's reading of the talk: a verdict, its weak and strong moments (each where it is), how it moved, the order to keep. */
export interface TalkAnalysis {
  by: string; verdict: string[];
  weak: Array<{ at: TalkAt | null; kind: string; title: string; said: string; why: string; fix: string }>;
  strong: Array<{ at: TalkAt | null; title: string; said: string }>;
  flow: Array<{ from: number; to: number; span: string; kind: 'on' | 'off' | 'jump'; label: string; note: string }>;
  order: string[];
}
export interface RefDiscussion { audio: string; seconds: number; lang: string | null; arguments: TalkArgument[]; off: TalkOff[]; line: string; analysis: TalkAnalysis | null }

export interface RefCard {
  id: string; title: string; by: string | null; line: string | null; why: string | null;
  thumb: string | null; url: string | null; icon: string; badge: string | null;
  /** Where it opens outside the app (YouTube), for a host that cannot open `url` itself. */
  web?: string | null;
  /** A video's clips this episode plays, each playable in the hub. */
  clips?: RefClip[];
  /** A recorded discussion of ours: its player, timeline and arguments. */
  discussion?: RefDiscussion;
}
export interface RefSection { key: string; title: string; icon: string; layout: 'video' | 'card' | 'row' | 'talk'; items: RefCard[] }
export interface RefChip { key: string; title: string; count: number }
export interface ReferencesHub { episode: string; title: string; lede: string | null; chips: RefChip[]; sections: RefSection[] }

/** The kinds of section, in the order the hub shows them; each source type falls into one. */
const SECTIONS: Array<{ key: string; title: string; icon: string; layout: 'video' | 'card' | 'row'; types: string[] }> = [
  { key: 'video', title: 'Videos', icon: 'play.rectangle.fill', layout: 'video', types: ['video', 'film', 'talk', 'lecture'] },
  { key: 'podcast', title: 'Podcasts', icon: 'mic.fill', layout: 'row', types: ['podcast', 'audio'] },
  { key: 'book', title: 'Books and texts', icon: 'books.vertical.fill', layout: 'card', types: ['book', 'diwan', 'scripture', 'document'] },
  { key: 'article', title: 'Articles', icon: 'doc.richtext', layout: 'row', types: ['article'] },
  { key: 'link', title: 'Links', icon: 'link', layout: 'row', types: [] },
];
const DOCS = { key: 'doc', title: 'Our docs', icon: 'doc.text.fill' };
const TALKS = { key: 'talk', title: 'Our discussions', icon: 'waveform' };

/** 754 → "12:34", 3725 → "1:02:05". */
export function clockOf(s: number): string {
  const t = Math.max(0, Math.round(s)); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = t % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(x)}` : `${p(m)}:${p(x)}`;
}
const STATUS: Record<string, string> = { covered: 'Covered', partly: 'Partly covered', missing: 'Not yet said' };
const at = (v: unknown): TalkAt | null => { const n = num(v); return n === null ? null : { at: n, label: clockOf(n) }; };

/** A page's meta.discussion → what the hub draws; null when it is not a usable talk. */
export function discussionOf(raw: unknown): RefDiscussion | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const audio = str(d.audio); const seconds = num(d.seconds);
  if (!audio || seconds === null) return null;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') as Record<string, unknown>[] : []);
  const args: TalkArgument[] = list(d.arguments).flatMap((a) => {
    const from = num(a.from), to = num(a.to);
    if (from === null || to === null) return [];
    const points = list(a.points).map((p) => ({ id: str(p.id) ?? '', text: str(p.text) ?? '', said: p.said === true, at: at(p.at) }));
    const issues = list(a.issues).map((i) => ({ kind: (i.kind === 'drift' ? 'drift' : 'fix') as 'fix' | 'drift',
      label: i.kind === 'drift' ? 'Drift' : 'Fix before the retake', text: str(i.text) ?? '', at: at(i.at) }));
    const said = points.filter((p) => p.said).length;
    const status = str(a.status) ?? 'partly';
    return [{ n: str(a.n) ?? '', title: str(a.title) ?? '', who: str(a.who) ?? '', ask: str(a.ask) ?? '', from, to,
      span: `${clockOf(from)}–${clockOf(to)}`, status, status_label: STATUS[status] ?? status, said: str(a.said) ?? '',
      points, issues,
      tally: [points.length ? `${said} of ${points.length} points said` : null,
              issues.length ? `${issues.length} ${issues.length === 1 ? 'issue' : 'issues'}` : null].filter(Boolean).join(' · ') }];
  }).sort((a, b) => a.from - b.from);
  const off: TalkOff[] = list(d.off).flatMap((o) => {
    const from = num(o.from); const to = num(o.to);
    return from === null ? [] : [{ from, to, span: to !== null ? `${clockOf(from)}–${clockOf(to)}` : clockOf(from), topic: str(o.topic) ?? '' }];
  });
  const issues = args.reduce((n, a) => n + a.issues.length, 0);
  const line = [`${Math.round(seconds / 60)} min`, `${args.length} arguments`, issues ? `${issues} issues` : null,
    off.length ? `${off.length} off the plan` : null].filter(Boolean).join(' · ');
  return { audio, seconds, lang: str(d.lang), arguments: args, off, line, analysis: analysisOf(d.analysis) };
}

/** Claude's analysis as the hub draws it (meta.discussion.analysis), times read as clocks; null when there is none. */
export function analysisOf(raw: unknown): TalkAnalysis | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') as Record<string, unknown>[] : []);
  const texts = (v: unknown) => (Array.isArray(v) ? v.map(str).filter((x): x is string => !!x) : []);
  const flow = list(a.flow).flatMap((f) => {
    const from = num(f.from), to = num(f.to);
    if (from === null || to === null) return [];
    const kind = f.kind === 'off' || f.kind === 'jump' ? f.kind : 'on';
    return [{ from, to, span: `${clockOf(from)}–${clockOf(to)}`, kind: kind as 'on' | 'off' | 'jump', label: str(f.label) ?? '', note: str(f.note) ?? '' }];
  }).sort((x, y) => x.from - y.from);
  const out: TalkAnalysis = {
    by: str(a.by) ?? 'Claude', verdict: texts(a.verdict),
    weak: list(a.weak).map((w) => ({ at: at(w.at), kind: str(w.kind) ?? '', title: str(w.title) ?? '', said: str(w.said) ?? '',
      why: str(w.why) ?? '', fix: str(w.fix) ?? '' })).sort((x, y) => (x.at?.at ?? 0) - (y.at?.at ?? 0)),
    strong: list(a.strong).map((w) => ({ at: at(w.at), title: str(w.title) ?? '', said: str(w.said) ?? '' })),
    flow, order: texts(a.order),
  };
  return out.verdict.length || out.weak.length || out.flow.length ? out : null;
}

const parse = (s: string | null): Record<string, unknown> => { try { const v = JSON.parse(s ?? '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** "07:58" or "1:02:03" → seconds, else null. */
const clock = (v: unknown): number | null => {
  const t = str(v); if (!t || !/^\d+(:\d{1,2}){1,2}$/.test(t)) return null;
  return t.split(':').reduce((a, p) => a * 60 + Number(p), 0);
};

/** Clip units → the clips each source plays, keyed by source, in order of their key then start. */
export function clipsBySource(rows: RefClipRow[]): Map<string, RefClip[]> {
  const out = new Map<string, RefClip[]>();
  for (const r of rows) {
    const m = parse(r.meta_json);
    const youtube = str(m.youtube); const start = clock(m.from); const end = clock(m.to);
    if (!youtube || start === null || end === null || end <= start) continue;
    const list = out.get(r.source_id) ?? [];
    list.push({ key: str(m.key), title: r.title, use: str(m.use), youtube, start, end, seconds: end - start });
    out.set(r.source_id, list);
  }
  for (const list of out.values()) list.sort((a, b) => (a.key ?? '').localeCompare(b.key ?? '') || a.start - b.start);
  return out;
}

/** A YouTube video's id, from its meta or its link. */
export function youtubeId(meta: Record<string, unknown>, url: string | null): string | null {
  const id = str(meta.video_id);
  if (id) return id;
  const m = url?.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/)([\w-]{11})/);
  return m ? m[1] : null;
}

function sourceCard(r: RefSourceRow, episode: string): RefCard {
  const m = parse(r.meta_json);
  const yt = youtubeId(m, r.url);
  const uses = m.uses && typeof m.uses === 'object' ? str((m.uses as Record<string, unknown>)[episode]) : null;
  const by = str(m.creator) ?? str(m.author) ?? str(m.channel);
  const mins = num(m.duration_min);
  const year = r.published_year ?? (str(m.date)?.slice(0, 4) ? Number(str(m.date)!.slice(0, 4)) : null);
  const line = [str(m.channel) && str(m.channel) !== by ? str(m.channel) : null, year ? String(year) : null,
    mins ? `${mins} min` : null, r.clips ? `${r.clips} ${r.clips === 1 ? 'clip' : 'clips'}` : null].filter(Boolean).join(' · ') || null;
  const web = r.url ?? (yt ? `https://www.youtube.com/watch?v=${yt}` : null);
  return {
    id: r.id, title: r.title, by, line, why: uses,
    thumb: yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : null,
    // with its script loaded it opens in the talk reader (the player over the script, which follows it); else outside
    url: r.talk ? `com.kmaps.app://wv/unit/${encodeURIComponent(r.talk)}` : web,
    web,
    icon: SECTIONS.find((s) => s.types.includes(r.source_type))?.icon ?? 'link',
    badge: r.talk ? 'Player and script' : r.clips ? 'Played in the episode' : null,
    ...(r.clip_list?.length ? { clips: r.clip_list } : {}),
  };
}

/** The hub: one section per kind that has something, our own pages last; chips count each, "All" first. */
export function referencesHub(episode: string, sources: RefSourceRow[], pages: RefPageRow[], hubPage: { title: string; lede: string | null } | null): ReferencesHub {
  const seen = new Set<string>();
  const unique = sources.filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)));
  const sections: RefSection[] = [];
  for (const sec of SECTIONS) {
    const rows = unique.filter((s) => (sec.types.length ? sec.types.includes(s.source_type) : !SECTIONS.some((x) => x.types.includes(s.source_type))));
    if (!rows.length) continue;
    // what the episode plays first, then by year
    rows.sort((a, b) => b.clips - a.clips || (a.published_year ?? 9999) - (b.published_year ?? 9999) || a.title.localeCompare(b.title));
    sections.push({ key: sec.key, title: sec.title, icon: sec.icon, layout: sec.layout, items: rows.map((r) => sourceCard(r, episode)) });
  }
  // our recorded discussions first: each its player, its timeline and its arguments; the rest of our pages after
  const talks = pages.flatMap((p) => { const d = discussionOf(p.discussion); return d ? [{ p, d }] : []; });
  if (talks.length) {
    sections.unshift({ ...TALKS, layout: 'talk', items: talks.map(({ p, d }) => ({
      id: p.id, title: p.title, by: null, line: d.line, why: null, thumb: null, url: p.link, icon: TALKS.icon, badge: 'Read the text',
      discussion: d })) });
  }
  const talkIds = new Set(talks.map((t) => t.p.id));
  const docs = pages.filter((p) => !talkIds.has(p.id)).sort((a, b) => a.seq - b.seq || a.title.localeCompare(b.title));
  if (docs.length) {
    sections.push({ ...DOCS, layout: 'row', items: docs.map((p) => ({
      id: p.id, title: p.title, by: null, line: [p.kind, `${p.minutes} min`].filter(Boolean).join(' · '), why: p.subtitle,
      thumb: null, url: p.link, icon: p.icon ?? DOCS.icon, badge: null })) });
  }
  const total = sections.reduce((a, s) => a + s.items.length, 0);
  return {
    episode, title: hubPage?.title ?? 'References', lede: hubPage?.lede ?? null,
    chips: [{ key: 'all', title: 'All', count: total }, ...sections.map((s) => ({ key: s.key, title: s.title, count: s.items.length }))],
    sections,
  };
}
