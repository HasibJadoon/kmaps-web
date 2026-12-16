/// The read API's view-models, built only from registry rows and episode rows — no word, colour, stage or section is
/// written here. Every label a screen shows is resolved from st_label; every section comes from st_view_section in its
/// order, filtered by its `when` rule and the asking platform. The apps render `kind` and nothing else.

import { holds, stageStates, type EpisodeFacts, type Rule } from './rules';
import type { EpisodeBundle, Registry } from './types';

const parse = <T>(s: string | null | undefined, d: T): T => { try { return s ? JSON.parse(s) as T : d; } catch { return d; } };
export const label = (reg: Registry, key: string | null | undefined) => (key ? reg.labels[key] ?? key : null);
const personKey = (ref: string) => ref.replace(/^CM:/, '').replace(/^PN:/, '');

export function factsOf(reg: Registry, b: EpisodeBundle): EpisodeFacts {
  const series = reg.series.find((s) => s.id === b.ep.series_ref);
  const resources: Record<string, number> = {};
  for (const r of b.resources) resources[r.group_key] = (resources[r.group_key] ?? 0) + 1;
  return {
    refs: { boundary_ref: b.ep.boundary_ref, scenes_ref: b.ep.scenes_ref, slides_ref: b.ep.slides_ref, folder_path: b.ep.folder_path },
    checks: Object.fromEntries(b.checks.map((c) => [c.check_key, c.result])),
    defined_checks: reg.checks.filter((c) => c.workflow_ref === series?.workflow_ref).map((c) => c.key),
    resources,
    takes: b.takes.filter((t) => t.status === 'kept').length,
    publications: b.publications.filter((p) => p.published_at || p.url).map((p) => p.part_key),
  };
}

export function stagesOf(reg: Registry, b: EpisodeBundle) {
  const wf = reg.series.find((s) => s.id === b.ep.series_ref)?.workflow_ref;
  const defs = reg.stages.filter((s) => s.workflow_ref === wf);
  const states = stageStates(defs.map((s) => ({ key: s.key, seq: s.seq, done_rule: parse<Rule>(s.done_rule_json, {}) })), factsOf(reg, b));
  return states.map((st) => {
    const d = defs.find((x) => x.key === st.key)!;
    return { key: st.key, label: label(reg, d.label_key), icon: d.icon_token, tone: d.tone_token, state: st.state };
  });
}

/// The stage the episode is in (current, or the last when all are done) — derived, never stored.
export function stageNow(reg: Registry, b: EpisodeBundle) {
  const st = stagesOf(reg, b);
  return st.find((s) => s.state === 'current') ?? st[st.length - 1] ?? null;
}

export function peopleOf(reg: Registry, b: EpisodeBundle) {
  return b.people.slice().sort((x, y) => x.seq - y.seq)
    .map((p) => ({ ref: p.person_ref, name: label(reg, `person.${personKey(p.person_ref)}`), role: p.role_key, role_label: label(reg, `role.${p.role_key}`) }));
}

/// A boundary as people read it: QR:40:1-5 → 40:1–5, QR:40:all → 40, QR:40:intro:1-7 → 40 intro 1–7, WV:bible:GEN.1-2 → GEN.1–2.
export function boundaryLabel(ref: string | null | undefined): string | null {
  if (!ref) return null;
  const q = ref.match(/^QR:(\d+):(.+)$/);
  if (q) return q[2] === 'all' ? q[1] : `${q[1]}:${q[2].replace(/^intro:/, 'intro ').replace(/(\d+)-(\d+)$/, (_, a, b) => (a === b ? a : `${a}–${b}`))}`;
  if (/^(SRC|AR|ROOT):/.test(ref)) return null;            // a source (an Arabic video) or a root has no range to show
  return ref.split(':').pop()!.replace(/(\d)-(\d)/g, '$1–$2');
}

/// One episode as a card: what lists, boards and the Now screen show.
export function card(reg: Registry, b: EpisodeBundle) {
  const s = reg.series.find((x) => x.id === b.ep.series_ref);
  const st = stageNow(reg, b);
  return {
    id: b.ep.id, no: b.ep.no, kind: b.ep.kind, title_en: b.ep.title_en, title_ar: b.ep.title_ar, boundary: boundaryLabel(b.ep.boundary_ref),
    boundary_ref: b.ep.boundary_ref,
    series: s ? { id: s.id, label: label(reg, s.label_key) } : null,
    // who records it: the episode's own channel, else its series' (0021 — both channels can take the same series)
    channel: channelOf(reg, b),
    arc: b.ep.arc_key ? label(reg, reg.arcs.find((a) => a.series_ref === b.ep.series_ref && a.key === b.ep.arc_key)?.label_key) : null,
    // a stage still in hand reads as the work being done ("To publish"); a finished episode as its last stage ("Published")
    stage: st ? { key: st.key, label: (st.state === 'current' ? reg.labels[`stage.${st.key}.now`] : null) ?? st.label, icon: st.icon, tone: st.tone,
                  state: st.state } : null,
    people: peopleOf(reg, b).filter((p) => p.role !== 'manager').map((p) => p.name),
    updated_at: b.ep.updated_at,
    domain: s ? domainOf(reg, s.domain_key) : null,
    // to watch it at once from a tile: its poster (YouTube's, or its cover file), its link, its latest cut on disk
    ...watchOf(reg, b),
    // the sprint in small: one dot per stage (done · current · ahead), and how many of its checks have passed
    steps: stagesOf(reg, b).map((x) => x.state),
    checks: { pass: b.checks.filter((x) => x.result === 'pass').length, total: reg.checks.filter((k) => k.workflow_ref === s?.workflow_ref).length },
  };
}

/// A YouTube link's poster picture (so a published film shows as its thumbnail in both apps), else null. A reference
/// clip cut from a YouTube video into R2 (…/refs/<video id>-<from>-<to>.mp4, scripts/studio/ref_clips.py) shows its
/// source video's picture.
export function youtubeThumb(url: string | null | undefined): string | null {
  const m = (url ?? '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{6,})/)
    ?? (url ?? '').match(/\/refs\/([\w-]{11})-\d{4}-\d{4}\.mp4$/);
  return m ? `https://i.ytimg.com/vi/${m[1]}/mqdefault.jpg` : null;
}

/// What a tile needs to show and play an episode: `thumb` (a web picture), `cover` (its cover file), `watch` (where it
/// is published), `cut` (its newest delivered or edited film file). Each is null when the episode has none.
export function watchOf(reg: Registry, b: EpisodeBundle) {
  const pub = b.publications.find((p) => p.part_key === 'long' && p.url) ?? b.publications.find((p) => p.url);
  const yt = b.resources.find((r) => youtubeThumb(r.url));
  const watch = pub?.url ?? yt?.url ?? null;
  const local = (g: string, rx: RegExp) => b.resources.filter((r) => r.group_key === g && r.local_path && rx.test(r.local_path))
    .sort((x, y) => (y.local_path ?? '').localeCompare(x.local_path ?? '', undefined, { numeric: true }))[0]?.local_path ?? null;
  const film = /\.(mp4|mov|m4v)$/i, pic = /\.(jpe?g|png)$/i;
  // the long's cover, not the Short's (whose file carries an S after the code: GHF01S_cover)
  const covers = b.resources.filter((r) => r.group_key === 'thumb' && r.local_path && pic.test(r.local_path)).map((r) => r.local_path as string);
  const cover = covers.find((c) => !/S_(cover|thumb)\./i.test(c)) ?? covers[0] ?? null;
  // the Short: its own cut (2_SHORT), cover (…S_cover) and link, so a series can play its Shorts as it plays its longs
  const shortPub = b.publications.find((p) => p.part_key === 'short' && p.url)?.url ?? null;
  const shortCover = covers.find((c) => /S_(cover|thumb)\./i.test(c)) ?? null;
  return { thumb: youtubeThumb(watch), watch, cover: fullPath(reg, b, cover),
    cut: fullPath(reg, b, local('delivery', film) ?? local('cut', film) ?? local('short', film)),
    short_cut: fullPath(reg, b, local('short', film)), short_cover: fullPath(reg, b, shortCover),
    short_watch: shortPub, short_thumb: youtubeThumb(shortPub) };
}

/// Arabic letters without their marks and the punctuation around them, to find a word in its line.
const bare = (s: string) => s.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[^\u0621-\u064A\u0671-\u06D3]/g, '');

/// The reaction view (VIEW:react): an Arabic video (km_arabic, its timed scenes, lines and words). Each scene's hardest
/// words (ar_scene_vocab, as the arabic worker serves them) become its word cards, timed to the moment the word is said.
/// Nothing is made here: the cards are the scene's own read words.
const TIER: Record<string, number> = { hard: 0, good: 1, easy: 2 };
export function reactPage(reg: Registry, b: EpisodeBundle,
  script: { video_id?: string | null; video_url?: string | null; title_ar?: string | null; title_en?: string | null; audio?: { play_url: string } | null;
            scenes?: Array<{ scene_no: number; title_ar?: string | null; title_en?: string | null; start?: number | null; end?: number | null;
                             vocab?: Array<{ word: string | null; line: number | null; gloss: string | null; lemma: string | null; tier: string | null }>;
                             lines?: Array<{ speaker?: string | null; ar?: string | null; en?: string | null; start?: number | null; end?: number | null; words?: number[][] | null }> }> } | null,
  platform: string, perScene = 3) {
  const scenes = (script?.scenes ?? []).map((sc) => {
    const picks = (sc.vocab ?? []).map((v, i) => ({ v, i }))
      .sort((x, y) => ((TIER[x.v.tier ?? ''] ?? 3) - (TIER[y.v.tier ?? ''] ?? 3)) || x.i - y.i).slice(0, perScene).map((p) => p.v);
    const cards = picks.map((v) => {
      const line = (sc.lines ?? [])[v.line ?? -1];
      const word = v.word ?? '';
      const toks = (line?.ar ?? '').split(/\s+/);
      const i = toks.findIndex((x) => bare(x).includes(bare(word)) && bare(word).length > 0);
      const at = (i >= 0 ? line?.words?.[i]?.[0] : null) ?? line?.start ?? sc.start ?? 0;
      return { word, lemma: v.lemma ?? null, gloss: v.gloss ?? null, at, line: v.line ?? null };
    }).sort((x, y) => (x.at as number) - (y.at as number));
    return { no: sc.scene_no, title_ar: sc.title_ar ?? null, title_en: sc.title_en ?? null, start: sc.start ?? null, end: sc.end ?? null,
      lines: (sc.lines ?? []).map((l) => ({ speaker: l.speaker ?? null, ar: l.ar ?? null, en: l.en ?? null, start: l.start ?? null, end: l.end ?? null,
        // when each word of `ar` (split on spaces) is said, so the line can come word by word
        words: (l.words ?? []).map((w) => w?.[0] ?? null) })),
      cards };
  });
  const data = {
    reaction: { episode: card(reg, b), video_id: script?.video_id ?? null, video_url: script?.video_url ?? null,
      title_ar: script?.title_ar ?? null, audio: script?.audio?.play_url ?? null, scenes,
      room: `studio/episodes/${b.ep.id}/room`, footage: prompterOf(reg, b).footage },
  };
  return { view: 'VIEW:react', id: b.ep.id, sections: fill(sectionsOf(reg, 'VIEW:react', platform), data) };
}

/// A domain as the apps show it: its name in English and Arabic (labels domain.<K>, domain.<K>.ar) and its tint token.
export function domainOf(reg: Registry, key: string) {
  const d = reg.domains.find((x) => x.key === key);
  return { key, label: label(reg, d?.label_key ?? `domain.${key}`), label_ar: reg.labels[`domain.${key}.ar`] ?? null, accent: d?.accent_token ?? null, motif: d?.motif ?? null };
}

/// A series with its numbers: episodes, how many are published, how many in each stage of its workflow.
export function seriesStats(reg: Registry, all: EpisodeBundle[]) {
  return seriesList(reg).map((s) => {
    const eps = all.filter((b) => b.ep.series_ref === s.id && b.ep.status === 'active' && b.ep.kind === 'long');
    const wf = reg.series.find((x) => x.id === s.id)?.workflow_ref;
    const defs = reg.stages.filter((x) => x.workflow_ref === wf).sort((a, b) => a.seq - b.seq);
    const done = eps.filter((b) => stagesOf(reg, b).every((x) => x.state === 'done')).length;
    const stages = defs.map((d) => ({ key: d.key, label: label(reg, d.label_key), tone: d.tone_token,
      count: eps.filter((b) => stageNow(reg, b)?.key === d.key && !stagesOf(reg, b).every((x) => x.state === 'done')).length }));
    return { ...s, label_ar: reg.labels[`${reg.series.find((x) => x.id === s.id)?.label_key}.ar`] ?? null, total: eps.length, published: done, stages };
  });
}

/// The channel an episode is recorded for: its own (st_episode.show_ref), else its series' (owner 2026-12-01: "both
/// channels can share the same series data — Ali and Hasib take it on the same data").
/// Is this episode filmed on the pair's own phones (the Camera app), never in the app? Its channel is listed in token
/// flow.slides_room — Do Zāwiya, for Qurʾān and Worldview alike; the slides in the code room steer the talk.
export function filmsOnPhones(reg: Registry, b: EpisodeBundle): boolean {
  const on = (reg.tokens.find((t) => t.key === 'flow.slides_room')?.value ?? '').split(';').map((x) => x.trim()).filter(Boolean);
  const ch = channelOf(reg, b)?.id;
  return !!ch && on.includes(ch);
}

export function channelOf(reg: Registry, b: EpisodeBundle) {
  const id = b.ep.show_ref ?? reg.series.find((x) => x.id === b.ep.series_ref)?.show_ref ?? null;
  const sh = id ? reg.shows.find((x) => x.id === id) : undefined;
  return sh ? { id: sh.id, label: label(reg, sh.label_key) } : null;
}

type TreeSeries = { id: string; label: string | null; subtitle: string | null; total: number; published: number; path: string;
                    channels: Array<{ id: string; label: string | null }> };
type TreeGroup = { id: string; label: string | null; depth: number; total: number; series: TreeSeries[]; groups: TreeGroup[] };

// ── the Studio as one recursive tree of nodes (0023) ─────────────────────────────────────────────────────────────────
// Owner 2026-12-01: "Studio → 2 channels → 3 domains each … easy is node base recursive, with a JSON column for structure".
// st_node: studio → channel → domain → groups to any depth → series. A node's structure_json is inherited downwards; a
// series both channels record is a node under each. Branches with nothing filmed are pruned ("only show when filled").

type NodeRow = NonNullable<Registry['nodes']>[number];
const kids = (reg: Registry, id: string | null) => (reg.nodes ?? []).filter((x) => x.parent_ref === id).sort((a, b) => a.seq - b.seq);
const nodeById = (reg: Registry, id: string) => (reg.nodes ?? []).find((x) => x.id === id);

/// the channel a node stands under (its nearest channel ancestor's SHOW:…), or null above the channels
export function channelOfNode(reg: Registry, id: string): string | null {
  for (let x = nodeById(reg, id); x; x = x.parent_ref ? nodeById(reg, x.parent_ref) : undefined) if (x.kind === 'channel') return x.ref;
  return null;
}
/// a node's structure with everything above it folded in (the nearer node wins)
export function structureOf(reg: Registry, id: string): Record<string, unknown> {
  const chain: NodeRow[] = [];
  for (let x = nodeById(reg, id); x; x = x.parent_ref ? nodeById(reg, x.parent_ref) : undefined) chain.unshift(x);
  return chain.reduce((acc, x) => ({ ...acc, ...parse<Record<string, unknown>>(x.structure_json, {}) }), {} as Record<string, unknown>);
}

/// a series' long episodes, as one channel sees them (all channels when channel is null)
const seriesEps = (reg: Registry, all: EpisodeBundle[], sid: string, channel: string | null) =>
  all.filter((b) => b.ep.series_ref === sid && b.ep.status === 'active' && b.ep.kind === 'long' && (!channel || channelOf(reg, b)?.id === channel));

function leafOf(reg: Registry, all: EpisodeBundle[], sid: string, channel: string | null): TreeSeries | null {
  const row = reg.series.find((x) => x.id === sid);
  if (!row || row.status !== 'active') return null;
  const eps = seriesEps(reg, all, sid, channel);
  if (!eps.length) return null;
  const ch = new Map<string, { id: string; label: string | null }>();
  for (const b of eps) { const c = channelOf(reg, b); if (c) ch.set(c.id, c); }
  return { id: sid, label: label(reg, row.label_key), subtitle: label(reg, row.subtitle_key) ?? null, total: eps.length,
           published: eps.filter((b) => stagesOf(reg, b).every((x) => x.state === 'done')).length,
           path: `studio/series/${sid}${channel ? `?channel=${encodeURIComponent(channel)}` : ''}`, channels: [...ch.values()] };
}

/// a node's children as the tree the apps draw (series straight under it, then groups to any depth), pruned, for a channel
export function nodeTree(reg: Registry, all: EpisodeBundle[], id: string, channel: string | null = channelOfNode(reg, id)) {
  const build = (parent: string, depth: number): { series: TreeSeries[]; groups: TreeGroup[] } => {
    const series: TreeSeries[] = []; const groups: TreeGroup[] = [];
    for (const k of kids(reg, parent)) {
      if (k.kind === 'series' && k.ref) { const l = leafOf(reg, all, k.ref, channel); if (l) series.push(l); }
      else if (k.kind === 'group') {
        const sub = build(k.id, depth + 1);
        if (sub.series.length || sub.groups.length) groups.push({ id: k.id, label: label(reg, k.label_key), depth, series: sub.series, groups: sub.groups,
          total: sub.series.reduce((n, x) => n + x.total, 0) + sub.groups.reduce((n, x) => n + x.total, 0) });
      }
    }
    return { series, groups };
  };
  return build(id, 0);
}

/// A domain's series as a tree across both channels (the domain-first pages): each channel's domain node, merged — a group
/// by its label, a series by its id (a series both channels record shows once, with all its episodes).
export function seriesTree(reg: Registry, domainKey: string, all: EpisodeBundle[]) {
  const doms = (reg.nodes ?? []).filter((x) => x.kind === 'domain' && x.ref === domainKey);
  const seen = new Set<string>();                    // a series filed differently by each channel still shows once
  const merge = (trees: Array<{ series: TreeSeries[]; groups: TreeGroup[] }>, depth = 0): { series: TreeSeries[]; groups: TreeGroup[] } => {
    const series = new Map<string, TreeSeries>();
    const byLabel = new Map<string, TreeGroup[]>();
    for (const t of trees) {
      for (const x of t.series) if (!seen.has(x.id)) { seen.add(x.id); series.set(x.id, leafOf(reg, all, x.id, null)!); }
      for (const g of t.groups) byLabel.set(g.label ?? g.id, [...(byLabel.get(g.label ?? g.id) ?? []), g]);
    }
    const groups = [...byLabel.values()].map((gs) => {
      const sub = merge(gs.map((g) => ({ series: g.series, groups: g.groups })), depth + 1);
      return { id: gs[0].id, label: gs[0].label, depth, series: sub.series, groups: sub.groups,
               total: sub.series.reduce((n, x) => n + x.total, 0) + sub.groups.reduce((n, x) => n + x.total, 0) };
    }).filter((g) => g.series.length || g.groups.length);
    return { series: [...series.values()].filter(Boolean), groups };
  };
  return merge(doms.map((d) => nodeTree(reg, all, d.id, channelOfNode(reg, d.id))));
}

/// A domain node as a door — the same shape as the domain-first doors, so the apps' DomainBody draws it unchanged:
/// counts, the views (with this channel), the tree under it, its one line.
export function nodeDoor(reg: Registry, all: EpisodeBundle[], id: string) {
  const node = nodeById(reg, id);
  if (!node || node.kind !== 'domain' || !node.ref) return null;
  const channel = channelOfNode(reg, id);
  const tree = nodeTree(reg, all, id, channel);
  const flat: TreeSeries[] = [];
  const walk = (t: { series: TreeSeries[]; groups: TreeGroup[] }) => { flat.push(...t.series); t.groups.forEach(walk); };
  walk(tree);
  const ids = new Set(flat.map((x) => x.id));
  const eps = all.filter((b) => ids.has(b.ep.series_ref) && b.ep.status === 'active' && b.ep.kind === 'long' && (!channel || channelOf(reg, b)?.id === channel));
  const open = eps.filter((b) => !stagesOf(reg, b).every((x) => x.state === 'done'));
  const q = channel ? `?channel=${encodeURIComponent(channel)}` : '';
  const sh = channel ? reg.shows.find((x) => x.id === channel) : undefined;
  return { ...domainOf(reg, node.ref), node: id, path: `studio/nodes/${id}`,
    channel: sh ? { id: sh.id, label: label(reg, sh.label_key) } : null,
    series: ids.size, total: eps.length, published: eps.length - open.length, doing: open.length,
    next: null, stages: stageFlow(reg, eps), series_list: flat.map((x) => ({ id: x.id, label: x.label, total: x.total, published: x.published, path: x.path })),
    views: viewsOf(reg, node.ref).map((v) => ({ ...v, path: v.path ? `${v.path}${v.path.includes('?') ? '&' : '?'}${q.slice(1)}`.replace(/[?&]$/, '') : null })),
    tree, structure: structureOf(reg, id),
    summary: [n(ids.size, 'series', 'series'), n(eps.length, 'episode', 'episodes'), `${eps.length - open.length} published`].join(' · ') };
}

/// The home: each channel with its domains (counts only — a domain's tree loads when it is opened).
export function channelDoors(reg: Registry, all: EpisodeBundle[]) {
  const root = (reg.nodes ?? []).find((x) => x.kind === 'studio');
  if (!root) return [];
  return kids(reg, root.id).filter((c) => c.kind === 'channel').map((c) => {
    const doms = kids(reg, c.id).filter((d) => d.kind === 'domain').map((d) => nodeDoor(reg, all, d.id)!).filter(Boolean)
      .map(({ tree: _t, series_list: _s, stages: _f, ...door }) => door);
    const total = doms.reduce((k, d) => k + d.total, 0), published = doms.reduce((k, d) => k + d.published, 0);
    return { id: c.id, show: c.ref, label: label(reg, c.label_key), path: `studio/nodes/${c.id}`, domains: doms, total, published,
             summary: [n(doms.reduce((k, d) => k + d.series, 0), 'series', 'series'), n(total, 'episode', 'episodes'), `${published} published`].join(' · ') };
  });
}

/// A node's page, as sections the apps already draw: a domain → `domain_header` with its door (tree, views — DomainBody);
/// a channel → `channel_doors` with that channel; the Studio → `channel_doors` with every channel.
export function nodePage(reg: Registry, all: EpisodeBundle[], id: string) {
  const node = nodeById(reg, id);
  if (!node) return null;
  const sec = (key: string, kind: string, data: unknown) => ({ key, kind, label: null, layout: null, data });
  if (node.kind === 'domain') return { view: 'VIEW:node', id, sections: [sec('header', 'domain_header', nodeDoor(reg, all, id))] };
  const chans = channelDoors(reg, all);
  return { view: 'VIEW:node', id, sections: [sec('channels', 'channel_doors', node.kind === 'channel' ? chans.filter((c) => c.id === id) : chans)] };
}

/// An episode's tabs: the series node's structure may name them; else its workflow's (st_workflow_tab). Each tab says which
/// folders of the episode's iCloud folder it reads — the apps read them only when the tab is opened.
export function tabsOf(reg: Registry, b: EpisodeBundle) {
  const node = (reg.nodes ?? []).find((x) => x.kind === 'series' && x.ref === b.ep.series_ref && channelOfNode(reg, x.id) === channelOf(reg, b)?.id)
    ?? (reg.nodes ?? []).find((x) => x.kind === 'series' && x.ref === b.ep.series_ref);
  const custom = node ? (structureOf(reg, node.id).tabs as Array<{ key: string; label_key: string; kind: string; folders: string[] }> | undefined) : undefined;
  if (custom?.length) return custom.map((t) => ({ key: t.key, label: label(reg, t.label_key), kind: t.kind, folders: t.folders }));
  const wf = reg.series.find((x) => x.id === b.ep.series_ref)?.workflow_ref;
  return (reg.tabs ?? []).filter((t) => t.workflow_ref === wf).sort((a, c) => a.seq - c.seq)
    .map((t) => ({ key: t.key, label: label(reg, t.label_key), kind: t.kind, folders: parse<string[]>(t.folders_json, []) }));
}

const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;

/// The dashboard's doors: each domain with its series, its counts and the episode to pick up next.
export function domainDoors(reg: Registry, all: EpisodeBundle[]) {
  const stats = seriesStats(reg, all);
  return reg.domains.slice().sort((a, b) => a.seq - b.seq).map((d) => {
    const mine = stats.filter((s) => s.domain.key === d.key);
    const eps = all.filter((b) => b.ep.status === 'active' && b.ep.kind === 'long' && mine.some((s) => s.id === b.ep.series_ref));
    const open = eps.filter((b) => !stagesOf(reg, b).every((x) => x.state === 'done')).sort((a, b) => stageIndex(reg, b) - stageIndex(reg, a) || a.ep.no - b.ep.no);
    return { ...domainOf(reg, d.key), path: `studio/domains/${d.key}`, series: mine.length, total: eps.length,
      published: eps.length - open.length, doing: open.length, next: open[0] ? card(reg, open[0]) : null,
      stages: stageFlow(reg, eps), series_list: mine.filter((s) => s.total > 0).map((s) => ({ id: s.id, label: s.label, total: s.total, published: s.published, path: `studio/series/${s.id}` })),
      views: viewsOf(reg, d.key), tree: seriesTree(reg, d.key, all),
      // the door's one line, counted properly (the app shows it as is)
      summary: [n(mine.filter((s) => s.total > 0).length, 'series', 'series'), n(eps.length, 'episode', 'episodes'), `${eps.length - open.length} published`].join(' · ') };
  });
}

/// The ways into a domain (owner 2026-12-01: "Qurʾān — Series · Sūras · Roots"): always its series; a sūra view when
/// any of its series is cut by āyāt; a roots view when one of its series is a roots series. Data, so the app draws tabs.
export function viewsOf(reg: Registry, key: string) {
  const mine = reg.series.filter((x) => x.domain_key === key && x.status === 'active');
  const views: Array<{ key: string; label: string; path: string | null }> = [{ key: 'series', label: label(reg, 'view.series') ?? 'Series', path: null }];
  if (mine.some((x) => x.boundary_kind === 'quran_range')) views.push({ key: 'surahs', label: label(reg, 'view.surahs') ?? 'Sūras', path: `studio/domains/${key}/surahs` });
  const roots = mine.find((x) => x.boundary_kind === 'quran_root');
  if (roots) views.push({ key: 'roots', label: label(reg, 'view.roots') ?? 'Roots', path: `studio/series/${roots.id}/roots` });
  return views.length > 1 ? views : [];
}

/// Episodes by the stage they stand in, across workflows: stages that share a key are one step (planned, cut,
/// published …), in the order they first appear by seq; a finished episode counts under its last stage.
export function stageFlow(reg: Registry, eps: EpisodeBundle[]) {
  const order: Array<{ key: string; label: string | null; label_ar: string | null; icon: string | null; tone: string | null; seq: number; last: boolean }> = [];
  for (const st of reg.stages.slice().sort((a, b) => a.seq - b.seq)) {
    const isLast = !reg.stages.some((x) => x.workflow_ref === st.workflow_ref && x.seq > st.seq);
    const had = order.find((o) => o.key === st.key);
    if (had) { had.last = had.last && isLast; continue; }
    order.push({ key: st.key, label: label(reg, st.label_key), label_ar: reg.labels[`${st.label_key}.ar`] ?? null, icon: st.icon_token, tone: st.tone_token, seq: st.seq, last: isLast });
  }
  // the closing stage (published) always comes last
  order.sort((a, b) => Number(a.last) - Number(b.last) || a.seq - b.seq);
  const total = Math.max(eps.length, 1);
  const count = (keys: string[]) => eps.filter((b) => keys.includes(stageNow(reg, b)?.key ?? '')).length;
  // the dashboard's phases are data (token flow.phases = "plan:planned;prep:research,scenes;…"): each phase gathers
  // the stages it names, under label flow.<phase> and icon icon.flow.<phase>. No token → one step per stage.
  const phases = (reg.tokens.find((t) => t.key === 'flow.phases')?.value ?? '').split(';').map((x) => x.trim()).filter(Boolean)
    .map((x) => { const [k, v] = x.split(':'); return { key: k.trim(), stages: (v ?? '').split(',').map((y) => y.trim()).filter(Boolean) }; });
  if (phases.length) {
    return phases.map((ph) => {
      const n = count(ph.stages);
      return { key: ph.key, label: label(reg, `flow.${ph.key}`), label_ar: reg.labels[`flow.${ph.key}.ar`] ?? null, icon: `icon.flow.${ph.key}`,
        tone: order.find((o) => ph.stages.includes(o.key))?.tone ?? null, count: n, pct: Math.round((n / total) * 100) };
    });
  }
  return order.map((o) => {
    const n = count([o.key]);
    return { key: o.key, label: o.label, label_ar: o.label_ar, icon: o.icon, tone: o.tone, count: n, pct: Math.round((n / total) * 100) };
  });
}

/// A view's sections in order, for this platform, those whose `when` rule holds for the episode (if any).
export function sectionsOf(reg: Registry, viewId: string, platform: string, facts?: EpisodeFacts) {
  return reg.sections.filter((s) => s.view_ref === viewId)
    .filter((s) => s.platforms === 'all' || s.platforms.split(',').map((x) => x.trim()).includes(platform))
    .filter((s) => !facts || holds(parse<Rule>(s.when_rule_json, {}), facts))
    .sort((a, b) => a.seq - b.seq)
    .map((s) => ({ key: s.key, kind: s.kind, label: label(reg, s.label_key), bind: s.bind, layout: s.layout }));
}

/// The manifest every app loads first: the look, all words, the navigation, the domains/shows/series.
export function manifest(reg: Registry, platform: string) {
  const nav = sectionsOf(reg, 'VIEW:nav', platform).map((s) => s.kind === 'nav_item'
    ? { ...s, view: s.bind, icon: s.layout }
    : { ...s, series: seriesList(reg) });
  return {
    version: reg.version,
    tokens: Object.fromEntries(reg.tokens.map((t) => [t.key, { kind: t.kind, value: t.value }])),
    labels: reg.labels,
    nav,
    views: reg.views.map((v) => ({ id: v.id, label: label(reg, v.label_key) })),
  };
}

export function seriesList(reg: Registry) {
  return reg.series.filter((s) => s.status === 'active').sort((a, b) => a.seq - b.seq).map((s) => ({
    id: s.id, label: label(reg, s.label_key), subtitle: label(reg, s.subtitle_key),
    show: label(reg, reg.shows.find((x) => x.id === s.show_ref)?.label_key),
    domain: { key: s.domain_key, label: label(reg, reg.domains.find((d) => d.key === s.domain_key)?.label_key),
      accent: reg.domains.find((d) => d.key === s.domain_key)?.accent_token ?? null },
  }));
}

/// Bind each section of a view to its data; unknown binds come back empty so the app shows the section's empty state.
function fill(sections: ReturnType<typeof sectionsOf>, data: Record<string, unknown>) {
  return sections.map((s) => ({ key: s.key, kind: s.kind, label: s.label, layout: s.layout, data: s.bind ? data[s.bind] ?? null : null }));
}

/// The one episode page: header, people, sprint stages, study resources, scenes, slides, checks, takes, publications —
/// in the order and with the rules VIEW:episode gives.
/// "QR:40:1-5" → {surah, from, to}; a whole-sūra boundary covers every āyah.
export function rangeOf(ref: string | null | undefined): { surah: number; from: number; to: number } | null {
  const m = (ref ?? '').match(/^QR:(\d+):(?:(\d+)-(\d+)|all)$/);
  if (!m) return null;
  return { surah: Number(m[1]), from: m[2] ? Number(m[2]) : 1, to: m[3] ? Number(m[3]) : 9999 };
}

/// Other series' episodes on the same āyāt (overlapping boundaries), grouped by series — worked out, never linked by hand.
export function relatedOf(reg: Registry, b: EpisodeBundle, all: EpisodeBundle[]) {
  const r = rangeOf(b.ep.boundary_ref);
  if (!r) return [];
  const groups: Array<{ key: string; label: string | null; icon: string; items: Array<{ title: string; url: string | null; local_path: string | null; thumb?: string | null }> }> = [];
  for (const o of all) {
    if (o.ep.series_ref === b.ep.series_ref || o.ep.status !== 'active') continue;
    const x = rangeOf(o.ep.boundary_ref);
    if (!x || x.surah !== r.surah || x.to < r.from || x.from > r.to || (x.from === 1 && x.to === 9999)) continue;
    const s = reg.series.find((y) => y.id === o.ep.series_ref);
    let g = groups.find((y) => y.key === o.ep.series_ref);
    if (!g) { g = { key: o.ep.series_ref, label: label(reg, s?.label_key), icon: 'icon.group.films', items: [] }; groups.push(g); }
    const yt = o.publications.find((p) => p.part_key === 'long' && p.url)?.url ?? null;
    g.items.push({ title: `${o.ep.title_en} · ${boundaryLabel(o.ep.boundary_ref)}`, url: yt ?? `com.kmaps.app://studio/episode/${o.ep.id}`, local_path: null });
  }
  return groups;
}

/// The roots met in an episode's āyāt, each joined to its root film where there is one (owner 2026-12-01: "passage and
/// roots" — a root is filmed once and the same video is referenced from every passage it occurs in). `roots` is QR's
/// /qr/roots/in for the episode's range, in reading order; the roots series' longs are matched by the root itself.
export function rootsGroup(reg: Registry, roots: Array<{ root: string; n: number; lemmas?: number }>, all: EpisodeBundle[]) {
  if (!roots.length) return null;
  const rootSeries = new Set(reg.series.filter((x) => x.boundary_kind === 'quran_root').map((x) => x.id));
  const films = new Map(all.filter((x) => rootSeries.has(x.ep.series_ref) && x.ep.kind === 'long' && x.ep.status === 'active' && x.ep.title_ar)
    .map((x) => [x.ep.title_ar!, x]));
  const filmed = roots.filter((r) => films.has(r.root)).length;
  return {
    key: 'roots', label: `${label(reg, 'group.roots') ?? 'Roots in these āyāt'} · ${filmed} of ${roots.length} filmed`, icon: 'icon.group.roots',
    // drawn as a grid of root slabs (owner 2026-12-01: "roots also 3D aesthetic grid"): each item carries its own fields —
    // the root, how often it comes in these āyāt, and its film's number when filmed — so the app needs no text to parse
    layout: 'roots',
    items: roots.map((r) => {
      const f = films.get(r.root);
      return f
        ? { title: ltrLines(`${r.root} — ${f.ep.title_en} · root ${String(f.ep.no).padStart(2, '0')}`), url: `com.kmaps.app://studio/episode/${f.ep.id}`, local_path: null,
            root: r.root, count: r.n, lemmas: r.lemmas ?? null, no: f.ep.no }
        : { title: ltrLines(`${r.root} · ${r.n}× · ${label(reg, 'roots.not_filmed') ?? 'not filmed yet'}`), url: null, local_path: null,
            root: r.root, count: r.n, lemmas: r.lemmas ?? null, no: null };
    }),
  };
}

export function episodePage(reg: Registry, b: EpisodeBundle, platform: string, all: EpisodeBundle[] = [],
                            roots: Array<{ root: string; n: number; lemmas?: number }> = []) {
  const facts = factsOf(reg, b);
  const c = card(reg, b);
  const wf = reg.series.find((s) => s.id === b.ep.series_ref)?.workflow_ref;
  const groups: Array<{ key: string; label: string | null; icon: string; layout: string | null; items: Array<{ title: string; url: string | null; local_path: string | null; thumb?: string | null }> }> = [];
  const phones = filmsOnPhones(reg, b);
  for (const r of b.resources.slice().sort((x, y) => x.seq - y.seq)) {
    // filmed on the phones, the slides carry the talk's flow (owner 2026-12-16: "this not needed, slides are enough")
    if (phones && r.group_key === 'flow') continue;
    let g = groups.find((x) => x.key === r.group_key);
    // how a group is drawn is data (token layout.group.<key>: "cards" = picture cards); rows when none
    if (!g) { g = { key: r.group_key, label: label(reg, `group.${r.group_key}`), icon: `icon.group.${r.group_key}`,
                    layout: reg.tokens.find((t) => t.key === `layout.group.${r.group_key}`)?.value ?? null, items: [] }; groups.push(g); }
    g.items.push({ title: ltrLines(r.label_override ?? r.ref ?? r.url ?? ''), url: r.url, local_path: fullPath(reg, b, r.local_path), thumb: youtubeThumb(r.url) });
  }
  // group order is data (token order.resource_groups); groups it does not name come after, as written
  const order = (reg.tokens.find((t) => t.key === 'order.resource_groups')?.value ?? '').split(',').map((x) => x.trim());
  const rank = (k: string) => { const i = order.indexOf(k); return i < 0 ? order.length : i; };
  groups.sort((a, b) => rank(a.key) - rank(b.key));
  const checks = reg.checks.filter((k) => k.workflow_ref === wf).sort((x, y) => x.seq - y.seq).map((k) => {
    const got = b.checks.find((x) => x.check_key === k.key);
    const result = got?.result ?? null;
    return { key: k.key, stage: k.stage_key, label: label(reg, k.label_key), result, result_label: result ? label(reg, `check.${result}`) : null,
      icon: result ? `icon.check.${result}` : null, note: got?.note ?? null,
      who: reg.labels[`${k.label_key}.who`] ?? null, url: got?.evidence_ref ?? null };
  });
  const data: Record<string, unknown> = {
    header: { ...c, folder: b.ep.folder_path },
    people: peopleOf(reg, b),
    stages: stagesOf(reg, b),
    resources: groups,
    related: [rootsGroup(reg, roots, all), ...relatedOf(reg, b, all)].filter((g) => g !== null),
    // an Arabic video's scenes (scenes_ref AR:ARTX:…) open the reaction view; a scene doc opens the presenter
    // a channel that films on its own phones (token flow.slides_room — Do Zāwiya, Qurʾān and Worldview alike) is never
    // recorded in the app: its read-along deck opens as Slides in the code room, and with no deck there is no button
    scenes: filmsOnPhones(reg, b)
      ? (b.ep.scenes_ref?.startsWith('CM:DOC:')
        ? { ref: b.ep.scenes_ref, run: `com.kmaps.app://readalong/${b.ep.scenes_ref}?episode=${encodeURIComponent(b.ep.id)}`, prompter: null, kind: 'slides' }
        : null)
      : b.ep.scenes_ref
      ? (b.ep.scenes_ref.startsWith('AR:')
        ? { ref: b.ep.scenes_ref, run: `studio/episodes/${b.ep.id}/react`, prompter: null, kind: 'react' }
        : { ref: b.ep.scenes_ref, run: `studio/episodes/${b.ep.id}/run`, prompter: `studio/episodes/${b.ep.id}/prompter`, kind: 'run' })
      : null,
    // the episode's slide deck: a written slides doc when it has one, else its scene doc played as slides on the iPad
    // (any domain; the two of us join it by the session's room code — the ?episode= opens that room)
    slides: b.ep.slides_ref ? { ref: b.ep.slides_ref, url: `com.kmaps.app://doc/${b.ep.slides_ref}` }
      : b.ep.scenes_ref?.startsWith('CM:DOC:') ? { ref: b.ep.scenes_ref, url: `com.kmaps.app://readalong/${b.ep.scenes_ref}?episode=${encodeURIComponent(b.ep.id)}` } : null,
    checks,
    // the episode's tabs ride with its folder: each tab reads its folders when opened
    folder: (() => { const f = folderOf(reg, b); return f ? { ...f, tabs: tabsOf(reg, b), code: b.ep.folder_path?.split(' ')[0] ?? null } : null; })(),
    tabs: tabsOf(reg, b),
    takes: b.takes,
    publications: b.publications.map((p) => ({ part: p.part_key, part_label: label(reg, `part.${p.part_key}`), url: p.url, published_at: p.published_at,
      chapters: parse(p.chapters_json, []) })),
  };
  return { view: 'VIEW:episode', id: b.ep.id, sections: fill(sectionsOf(reg, 'VIEW:episode', platform, facts), data) };
}

const stageIndex = (reg: Registry, b: EpisodeBundle) => {
  const st = stagesOf(reg, b);
  const cur = st.findIndex((s) => s.state === 'current');
  return cur < 0 ? st.length : cur;
};

/// Now: the episode closest to the camera, what is in production, what went out recently.
export function nowPage(reg: Registry, all: EpisodeBundle[], platform: string) {
  const live = all.filter((b) => b.ep.status === 'active' && b.ep.kind === 'long');
  const total = (b: EpisodeBundle) => stagesOf(reg, b).length;
  // which stages count as "next to film", in priority order, is data (token order.now_next)
  const nextOrder = (reg.tokens.find((t) => t.key === 'order.now_next')?.value ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const rank = (b: EpisodeBundle) => { const i = nextOrder.indexOf(stageNow(reg, b)?.key ?? ''); return i < 0 ? nextOrder.length : i; };
  const unfinished = live.filter((b) => stageIndex(reg, b) < total(b));
  const next = unfinished.filter((b) => rank(b) < nextOrder.length).sort((a, b) => rank(a) - rank(b) || a.ep.no - b.ep.no)[0] ?? null;
  const doing = unfinished.filter((b) => b !== next).sort((a, b) => stageIndex(reg, b) - stageIndex(reg, a));
  const published = live.filter((b) => stageIndex(reg, b) >= total(b))
    .sort((a, b) => (b.publications[0]?.published_at ?? '').localeCompare(a.publications[0]?.published_at ?? '')).slice(0, 6);
  const pubAll = live.length - unfinished.length;
  const data = { next: next ? card(reg, next) : null, doing: doing.map((b) => card(reg, b)), published: published.map((b) => card(reg, b)),
    domains: domainDoors(reg, all),
    channels: channelDoors(reg, all),
    flow: stageFlow(reg, live),
    totals: [
      { key: 'series', label: label(reg, 'total.series'), value: reg.series.filter((s) => s.status === 'active').length },
      { key: 'doing', label: label(reg, 'total.doing'), value: unfinished.length },
      { key: 'published', label: label(reg, 'total.published'), value: pubAll },
    ] };
  return { view: 'VIEW:now', sections: fill(sectionsOf(reg, 'VIEW:now', platform), data) };
}

/// Pipeline: one board per workflow (the sprint, the film), each with its stages as columns and the episodes in them.
export function pipelinePage(reg: Registry, all: EpisodeBundle[], platform: string) {
  const live = all.filter((x) => x.ep.status === 'active' && x.ep.kind === 'long');
  // boards in the order of the first series that uses each workflow (series seq is data)
  const wfs = [...new Set(reg.series.slice().sort((a, b) => a.seq - b.seq).map((s) => s.workflow_ref))]
    .filter((wf) => live.some((b) => reg.series.find((s) => s.id === b.ep.series_ref)?.workflow_ref === wf));
  const boards = wfs.map((wf) => {
    const cols = reg.stages.filter((s) => s.workflow_ref === wf).sort((a, b) => a.seq - b.seq)
      .map((s) => ({ key: s.key, label: label(reg, s.label_key), icon: s.icon_token, tone: s.tone_token, episodes: [] as ReturnType<typeof card>[] }));
    for (const b of live.filter((x) => reg.series.find((s) => s.id === x.ep.series_ref)?.workflow_ref === wf)) {
      cols.find((c) => c.key === stageNow(reg, b)?.key)?.episodes.push(card(reg, b));
    }
    return { key: wf, label: label(reg, `workflow.${wf.split(':')[1]}`), columns: cols };
  });
  return { view: 'VIEW:pipeline', sections: fill(sectionsOf(reg, 'VIEW:pipeline', platform), { boards }) };
}

/// A series: its header, then each arc's episodes in order, Shorts under their long.
/// An indexed file's whole path: the indexer stores it relative to the series' folder root (st_folder_layout), so the
/// root (`icloud:…` / `home:…`) goes in front; a path that already carries a root, or is absolute, stays as it is.
export function fullPath(reg: Registry, b: EpisodeBundle, p: string | null | undefined): string | null {
  if (!p) return null;
  if (/^(icloud:|home:|\/)/.test(p)) return p;
  const lays = (reg.layouts ?? []).filter((l) => l.owner_ref === b.ep.series_ref);
  const lay = lays.find((l) => l.root_path.startsWith('icloud:')) ?? lays[0];
  return lay ? `${lay.root_path}/${p}` : p;
}

/// The episode's production folder as its layout describes it (st_folder_layout): each subfolder in order with the
/// indexed files that live in it (resources that carry a local path). Null when the episode has no folder yet.
export function folderOf(reg: Registry, b: EpisodeBundle) {
  const lays = (reg.layouts ?? []).filter((l) => l.owner_ref === b.ep.series_ref);
  const lay = lays.find((l) => l.root_path.startsWith('icloud:')) ?? lays[0];
  if (!lay || !b.ep.folder_path) return null;
  const base = `${lay.root_path}/${b.ep.folder_path}`;
  const subs = parse<string[]>(lay.subfolders_json, []);
  const files = b.resources.filter((r) => r.local_path);
  const wf = reg.series.find((x) => x.id === b.ep.series_ref)?.workflow_ref;
  return { root: lay.root_path, path: base, rules: parse<Record<string, string>>(lay.asset_rules_json, {}),
    // the pipeline's steps with the folder each one watches (0022) — the apps show progress the same way the folder holds it
    steps: reg.stages.filter((x) => x.workflow_ref === wf).sort((x, y) => x.seq - y.seq).map((x) => ({ key: x.key, label: label(reg, x.label_key), folder: x.folder ?? null })),
    subfolders: subs.map((name) => ({
    name, path: `${base}/${name}`,
    files: files.filter((f) => (f.local_path ?? '').includes(`/${name}/`)).map((f) => ({ title: ltrLines(f.label_override ?? (f.local_path ?? '').split('/').pop() ?? ''), local_path: fullPath(reg, b, f.local_path) })),
  })) };
}

/// One domain: its header, its series as tiles, and what is in production in it.
export function domainPage(reg: Registry, key: string, all: EpisodeBundle[], platform: string) {
  const series = seriesStats(reg, all).filter((s) => s.domain.key === key).map((s) => ({ ...s, path: `studio/series/${s.id}` }));
  const door = domainDoors(reg, all).find((d) => d.key === key) ?? null;
  const doing = all.filter((b) => b.ep.status === 'active' && b.ep.kind === 'long' && series.some((s) => s.id === b.ep.series_ref)
    && !stagesOf(reg, b).every((x) => x.state === 'done')).sort((a, b) => stageIndex(reg, b) - stageIndex(reg, a)).map((b) => card(reg, b));
  return { view: 'VIEW:domain', id: key, sections: fill(sectionsOf(reg, 'VIEW:domain', platform), { header: door, series, doing }) };
}

export function seriesPage(reg: Registry, seriesId: string, all: EpisodeBundle[], platform: string, channel: string | null = null) {
  const s = seriesStats(reg, all).find((x) => x.id === seriesId) ?? null;
  // ?channel=SHOW:… narrows to one channel's episodes; the series (its data) is the same for both
  const eps = all.filter((b) => b.ep.series_ref === seriesId && b.ep.status === 'active' && (!channel || channelOf(reg, b)?.id === channel));
  const arcs = reg.arcs.filter((a) => a.series_ref === seriesId).sort((a, b) => a.seq - b.seq).map((a) => ({
    key: a.key, label: label(reg, a.label_key),
    episodes: eps.filter((b) => b.ep.arc_key === a.key && b.ep.kind === 'long').sort((x, y) => x.ep.no - y.ep.no).map((b) => ({
      ...card(reg, b), shorts: eps.filter((x) => x.ep.parent_ref === b.ep.id).sort((x, y) => x.ep.no - y.ep.no).map((x) => card(reg, x)),
    })),
  }));
  // A series of roots (boundary_kind quran_root) is a grid to pick from, not a list to read down (owner 2026-12-01:
  // "roots as a grid — select script, Long or any Short, and take video"): the episode list goes out as layout `grid`.
  const grid = reg.series.find((x) => x.id === seriesId)?.boundary_kind === 'quran_root';
  const sections = fill(sectionsOf(reg, 'VIEW:series', platform), { header: s, arcs })
    .map((x) => (grid && x.kind === 'episode_list' ? { ...x, layout: 'grid' } : x));
  return { view: 'VIEW:series', id: seriesId, sections };
}

/// Recording (the presenter): the episode's scenes from its scene doc, numbered, current + next shown by the app.
/// `scenes` is the content worker's /cm/scenes payload; the app needs nothing else to run a take.
export function runPage(reg: Registry, b: EpisodeBundle, scenes: { scenes?: Array<Record<string, unknown>> } | null, platform: string, view = 'VIEW:run') {
  const data = {
    scenes: { episode: card(reg, b), people: peopleOf(reg, b).filter((p) => p.role !== 'manager'), items: scenes?.scenes ?? [],
      next_label: label(reg, 'presenter.next'), scene_label: label(reg, 'presenter.scene'),
      room: `studio/episodes/${b.ep.id}/room`, prompter: prompterOf(reg, b), reader: readerOf(b) },
  };
  return { view, id: b.ep.id, sections: fill(sectionsOf(reg, view, platform), data) };
}

/// The episode's script as the one reader reads it (owner 2026-12-01: "reader universal with infographics"): its `read`
/// resource — ref = the km_content doc (/cm/reader/doc/:id), url = the app link. Null when the episode has none; the app
/// then draws the scenes' plain lines.
export function readerOf(b: EpisodeBundle): { doc: string; url: string | null; title: string | null } | null {
  const r = b.resources.filter((x) => x.group_key === 'read' && x.ref).sort((x, y) => x.seq - y.seq)[0];
  return r ? { doc: r.ref as string, url: r.url ?? null, title: r.label_override ?? null } : null;
}

/// The optional prompter: its words (labels prompter.*) and where a take recorded on the Mac goes — the episode's
/// footage folder from its series' layout (root + folder_path + the folder the `footage` asset rule names). No folder
/// yet → footage is null and the Mac keeps the take in Movies; iOS always saves to Photos.
export function prompterOf(reg: Registry, b: EpisodeBundle) {
  const labels = Object.fromEntries(Object.entries(reg.labels).filter(([k]) => k.startsWith('prompter.')).map(([k, v]) => [k.slice(9), v]));
  const lay = (reg.layouts ?? []).find((l) => l.owner_ref === b.ep.series_ref && l.root_path.startsWith('icloud:'));
  let footage: string | null = null;
  if (lay && b.ep.folder_path) {
    let rules: Record<string, string> = {};
    try { rules = JSON.parse(lay.asset_rules_json || '{}'); } catch { /* no rules */ }
    const dir = (rules.footage ?? '').split('/')[0];
    if (dir) footage = `${lay.root_path}/${b.ep.folder_path}/${dir}`;
  }
  return { labels, footage };
}

/// The words and face the scene shaper needs, from the registry (labels presenter.*, token face.<series>).
export function sceneParams(reg: Registry, b: EpisodeBundle): Record<string, string> {
  return {
    face: reg.tokens.find((t) => t.key === `face.${b.ep.series_ref}`)?.value ?? reg.tokens.find((t) => t.key === 'face.default')?.value ?? 'amiri',
    meaning: label(reg, 'presenter.meaning') ?? '', lesson: label(reg, 'presenter.lesson') ?? '', units: label(reg, 'presenter.units') ?? '',
  };
}

/// "## 40:3 — …" / "## 40:4–5 …" → the āyāt that section is on (in the episode's sūra), or [] for an introduction.
export function ayatOfHeading(h: string, surah: number): number[] {
  const m = h.match(/(\d+):(\d+)(?:\s*[–-]\s*(\d+))?/);
  if (!m || Number(m[1]) !== surah) return [];
  const a = Number(m[2]), z = Number(m[3] ?? m[2]);
  return Array.from({ length: Math.max(0, z - a + 1) }, (_, i) => a + i);
}

/// English-primary text with Arabic inside: a line that holds Latin AND Arabic letters is marked left-to-right (U+200E), so a
/// line that happens to begin with an Arabic word is not laid out right-to-left. Pure-Arabic lines stay as they are.
export function ltrLines(s: string): string {
  return s.split('\n').map((l) => (/[A-Za-z]/.test(l) && /[\u0600-\u06FF]/.test(l) && !l.startsWith('\u200E') ? '\u200E' + l : l)).join('\n');
}

/// Study: one column per mufassir (the episode's tafsīr scripts), one row per āyah of the boundary, plus the
/// introductions; a mufassir with nothing on an āyah gets an explicit silent cell.
export function studyPage(reg: Registry, b: EpisodeBundle, docs: Array<{ title: string; body: string }>, platform: string) {
  const m = (b.ep.boundary_ref ?? '').match(/^QR:(\d+):(\d+)-(\d+)$/);
  const surah = m ? Number(m[1]) : 0, from = m ? Number(m[2]) : 0, to = m ? Number(m[3]) : -1;
  const silent = label(reg, 'empty.silent_on_ayah');
  const cols = docs.map((d) => {
    const parts: Array<{ heading: string; ayat: number[]; text: string }> = [];
    for (const chunk of d.body.split(/\n(?=## )/)) {
      const head = chunk.match(/^## (.+)/);
      if (!head) continue;
      parts.push({ heading: ltrLines(head[1].trim()), ayat: ayatOfHeading(head[1], surah), text: ltrLines(chunk.replace(/^## .+\n?/, '').trim()) });
    }
    return { title: ltrLines(d.title), parts };
  });
  const rows = [];
  // No āyah range (a root episode, boundary ROOT:<id>): its study is the essay's own sections in order — each
  // `## ` heading a row, with every column's text under that heading (owner 2026-12-01: Study was empty for a root).
  if (!m) {
    const heads = [...new Set(cols.flatMap((c) => c.parts.map((p) => p.heading)))];
    for (const h of heads) {
      rows.push({ ayah: h, cells: cols.map((c) => {
        const p = c.parts.find((x) => x.heading === h);
        return p && p.text ? { mufassir: c.title, heading: p.heading, text: p.text, shared: null } : { mufassir: c.title, silent };
      }) });
    }
    return { view: 'VIEW:study', id: b.ep.id, sections: fill(sectionsOf(reg, 'VIEW:study', platform), { ayat: { columns: cols.map((c) => c.title), intro: [], rows } }) };
  }
  for (let a = from; a <= to; a++) {
    rows.push({ ayah: `${surah}:${a}`, cells: cols.map((c) => {
      const p = c.parts.find((x) => x.ayat.includes(a));
      return p ? { mufassir: c.title, heading: p.heading, text: p.text, shared: p.ayat.length > 1 ? p.ayat : null } : { mufassir: c.title, silent };
    }) });
  }
  const intro = cols.map((c) => ({ mufassir: c.title, parts: c.parts.filter((p) => p.ayat.length === 0 && p.text) }))
    .filter((c) => c.parts.length);
  return { view: 'VIEW:study', id: b.ep.id, sections: fill(sectionsOf(reg, 'VIEW:study', platform), { ayat: { columns: cols.map((c) => c.title), intro, rows } }) };
}
