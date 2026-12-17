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
export interface RefPageRow { id: string; title: string; key: string | null; subtitle: string | null; icon: string | null; kind: string | null; seq: number; minutes: number; link: string }

export interface RefCard {
  id: string; title: string; by: string | null; line: string | null; why: string | null;
  thumb: string | null; url: string | null; icon: string; badge: string | null;
  /** Where it opens outside the app (YouTube), for a host that cannot open `url` itself. */
  web?: string | null;
  /** A video's clips this episode plays, each playable in the hub. */
  clips?: RefClip[];
}
export interface RefSection { key: string; title: string; icon: string; layout: 'video' | 'card' | 'row'; items: RefCard[] }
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
  const docs = [...pages].sort((a, b) => a.seq - b.seq || a.title.localeCompare(b.title));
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
