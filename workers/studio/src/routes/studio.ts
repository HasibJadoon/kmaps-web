/// The one Studio's read API (owner 2026-11-26: "Claude writes, the app just reads"). Every route is a GET that serves a
/// view-model built only from D1 rows (studio/model.ts); the apps render it. Old routes stay beside it until P7.
///   GET /st/studio?platform=ios|ipad|mac&locale=en      manifest: look, words, navigation, series (ETag = registry version)
///   GET /st/studio/now                                  next to film · in production · recently published
///   GET /st/studio/pipeline                             every episode in its stage's column
///   GET /st/studio/domains/:key                         one domain: its series as tiles, what is in production
///   GET /st/studio/series/:id                           arcs → episodes (Shorts under their long)
///   GET /st/studio/episodes/:id                         the one episode page (old ids resolve through st_id_alias)
///   GET /st/studio/episodes/:id/run                     Recording: the scenes for the presenter (via CONTENT)
///   GET /st/studio/episodes/:id/react                   a reaction: the Arabic video's scenes and word cards
///   GET /st/studio/episodes/:id/prompter                the same scenes for the optional prompter + camera
///   GET /st/studio/episodes/:id/study                   Study: mufassirūn side by side per āyah (via CONTENT)
///   GET /st/studio/episodes/:id/takes                   the live room's takes and markers
///   WS  /st/studio/episodes/:id/room                    the episode's live room (studio/room.do.ts)
import type { Router } from '../../../shared/src/router';
import { actorRef } from '../../../shared/src/auth';
import { badRequest, notFound, ok, unauthorized } from '../../../shared/src/response';
import type { StudioEnv } from '../env';
import { loadEpisodes, loadRegistry, resolveId } from '../studio/load';
import { card, label, channelOf, nodePage, domainPage, episodePage, manifest, reactPage, nowPage, pipelinePage, runPage, sceneParams, seriesPage, studyPage } from '../studio/model';

const opts = (req: Request) => {
  const sp = new URL(req.url).searchParams;
  return { platform: sp.get('platform') ?? 'ios', locale: sp.get('locale') ?? 'en' };
};

/// an āyah span as people write it: 40:6, not 40:6–6
const span = (a: number, b: number) => (a === b ? String(a) : `${a}–${b}`);

export function studioRoutes(router: Router<StudioEnv>) {
  router.get('/st/studio', async (req, env) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const reg = await loadRegistry(env.DB_ST, o.locale);
    if (req.headers.get('If-None-Match') === `"${reg.version}"`) return new Response(null, { status: 304 });
    const res = ok(manifest(reg, o.platform));
    res.headers.set('ETag', `"${reg.version}"`);
    return res;
  });

  router.get('/st/studio/now', async (req, env) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST)]);
    return ok(nowPage(reg, eps, o.platform));
  });

  router.get('/st/studio/pipeline', async (req, env) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST)]);
    return ok(pipelinePage(reg, eps, o.platform));
  });

  router.get('/st/studio/domains/:key', async (req, env, { key }) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST)]);
    if (!reg.domains.some((d) => d.key === key)) return notFound(`domain ${key}`);
    return ok(domainPage(reg, key, eps, o.platform));
  });

  // A domain by sūra (owner 2026-12-01: "Sūras — check current: each series has 40, later others"): every sūra with how
  // many episodes stand on it (filming order, 40 first), and for the chosen one its passages, each with the episodes of
  // every series on its āyāt and a way to its roots. Episodes are placed by their boundary (QR:s:a-b, QR:s:all).
  router.get('/st/studio/domains/:key/surahs', async (req, env, { key }) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST)]);
    if (!reg.domains.some((d) => d.key === key)) return notFound(`domain ${key}`);
    const mineIds = new Set(reg.series.filter((x) => x.domain_key === key).map((x) => x.id));
    const range = (r: string | null) => {
      const m = (r ?? '').match(/^QR:(\d+):(?:(\d+)-(\d+)|all|intro.*)$/);
      return m ? { s: Number(m[1]), a: m[2] ? Number(m[2]) : 0, b: m[3] ? Number(m[3]) : 9999 } : null;
    };
    // ?channel=SHOW:… — one channel's episodes on each sūra (the channel → domain → Sūras view)
    const chan = new URL(req.url).searchParams.get('channel');
    const placed = eps.filter((b) => b.ep.status === 'active' && b.ep.kind === 'long' && mineIds.has(b.ep.series_ref) && (!chan || channelOf(reg, b)?.id === chan))
      .map((b) => ({ b, r: range(b.ep.boundary_ref) })).filter((x) => x.r) as Array<{ b: typeof eps[number]; r: { s: number; a: number; b: number } }>;
    const count = new Map<number, number>();
    for (const x of placed) count.set(x.r.s, (count.get(x.r.s) ?? 0) + 1);
    const sr = await env.QR.fetch('https://km-quran/qr/surahs').catch(() => null);
    const surahs = sr && sr.ok ? (((await sr.json()) as { data?: Array<{ id: number; name_ar?: string; name_translit?: string; name_en?: string }> }).data ?? []) : [];
    const rank = (n: number) => (n + 74) % 114;
    const asked = Number(new URL(req.url).searchParams.get('surah') ?? '') || null;
    const surah = asked ?? ([...count.keys()].sort((x, y) => rank(x) - rank(y))[0] ?? 40);
    const name = (n: number) => { const x = surahs.find((y) => y.id === n); return x ? x.name_translit || x.name_en || '' : ''; };
    type Passage = { passage_no: number; ayah_from: number; ayah_to: number; title: string | null; title_short?: string | null };
    const pr = await env.QR.fetch(`https://km-quran/qr/study/surahs/${surah}/passages`).catch(() => null);
    const passages = pr && pr.ok ? (((await pr.json()) as { data?: Passage[] }).data ?? []) : [];
    const seriesLabel = (id: string) => label(reg, reg.series.find((x) => x.id === id)?.label_key) ?? id;
    const here = placed.filter((x) => x.r.s === surah);
    const roots = reg.series.find((x) => x.domain_key === key && x.boundary_kind === 'quran_root');
    return ok({
      surah, title: `Sūra ${surah} · ${name(surah)}`,
      surahs: surahs.slice().sort((x, y) => rank(x.id) - rank(y.id)).map((x) => {
        const n = count.get(x.id) ?? 0;
        return { no: x.id, label: `${x.id} · ${name(x.id)}`, ar: x.name_ar ?? null, count: n, count_label: n ? `${n} episode${n === 1 ? '' : 's'}` : '' };
      }),
      // episodes on the whole sūra (an introduction, a map of it) come first
      whole: here.filter((x) => x.r.a === 0).map((x) => ({ ...card(reg, x.b), series_label: seriesLabel(x.b.ep.series_ref) })),
      passages: passages.map((p) => {
        const on = here.filter((x) => x.r.a > 0 && x.r.a <= p.ayah_to && x.r.b >= p.ayah_from);
        return { no: p.passage_no, label: `${surah}:${span(p.ayah_from, p.ayah_to)}`, title: p.title_short ?? p.title ?? null,
                 count_label: on.length ? `${on.length} episode${on.length === 1 ? '' : 's'}` : 'nothing filmed yet',
                 roots_path: roots ? `studio/series/${roots.id}/roots?surah=${surah}&passage=${p.passage_no}` : null,
                 episodes: on.map((x) => ({ ...card(reg, x.b), series_label: seriesLabel(x.b.ep.series_ref) })) };
      }),
    });
  });

  // a node of the Studio tree (0023): the Studio, a channel (its domains) or a domain (its tree and views)
  router.get('/st/studio/nodes/:id', async (req, env, { id }) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST)]);
    const page = nodePage(reg, eps, decodeURIComponent(id));
    return page ? ok(page) : notFound(`node ${id}`);
  });

  router.get('/st/studio/series/:id', async (req, env, { id }) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST)]);
    if (!reg.series.some((s) => s.id === id)) return notFound(`series ${id}`);
    return ok(seriesPage(reg, id, eps, o.platform, new URL(req.url).searchParams.get('channel')));
  });

  // A roots series is global — one film per Qurʾānic root; a sūra or a passage is only a view of it (owner 2026-12-01:
  // "group by sūra — that's just a join, to view all roots of a sūra, and of a passage"). The roots in scope come from
  // QR (/qr/roots/in, in the reading order from Sūra 40); each is joined to its filmed episode, if there is one, by
  // the root itself (a long's title_ar), with its Shorts. ?surah=40 adds that sūra's passages, ?passage=N narrows to one.
  router.get('/st/studio/series/:id/roots', async (req, env, { id }) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const sp = new URL(req.url).searchParams;
    const surah = Number(sp.get('surah') ?? '') || null, pno = Number(sp.get('passage') ?? '') || null;
    const onlyFilmed = sp.get('filmed') === '1';
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST)]);
    if (!reg.series.some((s) => s.id === id)) return notFound(`series ${id}`);
    const qr = async <T>(path: string): Promise<T | null> => {
      const r = await env.QR.fetch(`https://km-quran${path}`).catch(() => null);
      return r && r.ok ? (((await r.json()) as { data?: T }).data ?? null) : null;
    };
    type Passage = { passage_no: number; ayah_from: number; ayah_to: number; title: string | null; title_short?: string | null };
    type Surah = { id: number; name_ar?: string | null; name_en?: string | null; name_translit?: string | null };
    const [surahs, passages] = await Promise.all([
      qr<Surah[]>('/qr/surahs'),
      surah ? qr<Passage[]>(`/qr/study/surahs/${surah}/passages`) : Promise.resolve(null),
    ]);
    const p = pno ? (passages ?? []).find((x) => x.passage_no === pno) : undefined;
    const qs = new URLSearchParams();
    if (surah) qs.set('surah', String(surah));
    if (p) { qs.set('from', String(p.ayah_from)); qs.set('to', String(p.ayah_to)); }
    const inScope = (await qr<{ roots: Array<{ root: string; n: number; lemmas?: number; first: string }> }>(`/qr/roots/in?${qs}`))?.roots ?? [];
    const mine = eps.filter((b) => b.ep.series_ref === id && b.ep.status === 'active');
    const filmed = new Map(mine.filter((b) => b.ep.kind === 'long' && b.ep.title_ar).map((b) => [b.ep.title_ar!, b]));
    const nameOf = (x?: Surah) => (x ? x.name_translit || x.name_en || '' : '');
    const cur = surah ? (surahs ?? []).find((x) => x.id === surah) : undefined;
    const filmedN = inScope.filter((r) => filmed.has(r.root)).length;
    const shown = onlyFilmed ? inScope.filter((r) => filmed.has(r.root)) : inScope;
    // every word the screen shows is made here; the app draws it and sends back the scope it was given
    return ok({
      scope: { surah, passage: p ? p.passage_no : null, filmed: onlyFilmed },
      title: !surah ? 'Every Qurʾānic root' : `Sūra ${surah} · ${nameOf(cur)}${p ? ` · ${surah}:${span(p.ayah_from, p.ayah_to)}` : ''}`,
      count_label: `${filmedN} of ${inScope.length} filmed`,
      surah_label: cur ? `Sūra ${surah} · ${nameOf(cur)}` : 'By sūra',
      // the sūra menu in the order the series films: 40 first, then 41 → 114, then 1 → 39
      surahs: (surahs ?? []).slice().sort((x, y) => ((x.id + 74) % 114) - ((y.id + 74) % 114))
        .map((x) => ({ no: x.id, label: `${x.id} · ${nameOf(x)}`, ar: x.name_ar ?? null })),
      passages: (passages ?? []).map((x) => ({ no: x.passage_no, label: span(x.ayah_from, x.ayah_to), title: x.title_short ?? x.title ?? null })),
      roots: shown.map((r) => {
        const b = filmed.get(r.root);
        return { root: r.root, n: r.n, lemmas: r.lemmas ?? null, first: r.first, count_label: `${r.n}×`,
                 episode: b ? { ...card(reg, b), shorts: mine.filter((x) => x.ep.parent_ref === b.ep.id).sort((x, y) => x.ep.no - y.ep.no).map((x) => card(reg, x)) } : null };
      }),
    });
  });

  router.get('/st/studio/episodes/:id', async (req, env, { id }) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const eid = await resolveId(env.DB_ST, id);
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST)]);
    const b = eps.find((e) => e.ep.id === eid);
    if (!b) return notFound(`episode ${id}`);
    // an episode on a range of āyāt lists the roots met in it, each linked to its root film (QR /qr/roots/in)
    const m = (b.ep.boundary_ref ?? '').match(/^QR:(\d+):(\d+)-(\d+)$/);
    let roots: Array<{ root: string; n: number; lemmas?: number }> = [];
    if (m) {
      const r = await env.QR.fetch(`https://km-quran/qr/roots/in?surah=${m[1]}&from=${m[2]}&to=${m[3]}`).catch(() => null);
      roots = r && r.ok ? (((await r.json()) as { data?: { roots: Array<{ root: string; n: number; lemmas?: number }> } }).data?.roots ?? []) : [];
    }
    return ok(episodePage(reg, b, o.platform, eps, roots));
  });

  // Recording: the episode's scenes (from its scene doc in km_content, over CONTENT), for the presenter screen.
  // The prompter (optional, opened beside Record): the same scenes, drawn as one scrolling script over the camera.
  const scenePage = (view: 'VIEW:run' | 'VIEW:prompter') => async (req: Request, env: StudioEnv, { id }: Record<string, string>) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const eid = await resolveId(env.DB_ST, id);
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST, eid)]);
    const b = eps[0];
    if (!b) return notFound(`episode ${id}`);
    let scenes = null;
    if (b.ep.scenes_ref && env.CONTENT) {
      const qs = new URLSearchParams(sceneParams(reg, b)).toString();
      const r = await env.CONTENT.fetch(new Request(`https://content/cm/scenes/${encodeURIComponent(b.ep.scenes_ref)}?${qs}`, { headers: req.headers }));
      if (r.ok) scenes = ((await r.json()) as { data: { scenes: Array<Record<string, unknown>> } }).data;
    }
    return ok(runPage(reg, b, scenes, o.platform, view));
  };
  router.get('/st/studio/episodes/:id/run', scenePage('VIEW:run'));

  // A reaction: the Arabic video's scenes with their words (ARABIC /ar/text/units/:id/script).
  router.get('/st/studio/episodes/:id/react', async (req, env, { id }) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const eid = await resolveId(env.DB_ST, id);
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST, eid)]);
    const b = eps[0];
    if (!b) return notFound(`episode ${id}`);
    const unit = (b.ep.scenes_ref ?? '').replace(/^AR:/, '');
    if (!unit || !env.ARABIC) return ok(reactPage(reg, b, null, o.platform));
    const sr = await env.ARABIC.fetch(new Request(`https://arabic/ar/text/units/${encodeURIComponent(unit)}/script?vocab=1`, { headers: req.headers }));  // ?vocab=1: the shape with words (the arabic worker caches by URL)
    const script = sr.ok ? ((await sr.json()) as { data: Parameters<typeof reactPage>[2] }).data : null;
    return ok(reactPage(reg, b, script, o.platform));
  });
  router.get('/st/studio/episodes/:id/prompter', scenePage('VIEW:prompter'));

  // Study: the five mufassirūn side by side per āyah, from the episode's tafsīr scripts (km_content essays).
  router.get('/st/studio/episodes/:id/study', async (req, env, { id }) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const eid = await resolveId(env.DB_ST, id);
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST, eid)]);
    const b = eps[0];
    if (!b) return notFound(`episode ${id}`);
    // a passage's tafsīr scripts, or a root's study doc (group `study`) — both essays, read the same way
    const slugs = b.resources.filter((r) => (r.group_key === 'tafsir' || r.group_key === 'study') && r.url?.startsWith('com.kmaps.app://essay/'))
      .sort((x, y) => x.seq - y.seq).map((r) => ({ slug: r.url!.slice('com.kmaps.app://essay/'.length), title: r.label_override ?? '' }));
    const docs = env.CONTENT ? (await Promise.all(slugs.map(async (s) => {
      const r = await env.CONTENT!.fetch(new Request(`https://content/cm/essays/${encodeURIComponent(s.slug)}`, { headers: req.headers }));
      return r.ok ? { title: s.title, body: ((await r.json()) as { data: { body: string } }).data.body } : null;
    }))).filter((d): d is { title: string; body: string } => !!d) : [];
    return ok(studyPage(reg, b, docs, o.platform));
  });

  // The episode's live room (any number of devices; solo episodes use it for takes too).
  router.get('/st/studio/episodes/:id/room', async (req, env, { id }) => {
    const user = actorRef(req);
    if (!user) return unauthorized('Authenticated user required');
    if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket' || !env.EPISODE_ROOM) return notFound('room');
    const eid = await resolveId(env.DB_ST, id);
    if (!(await env.DB_ST.prepare(`SELECT 1 FROM st_episode WHERE id = ?`).bind(eid).first())) return notFound(`episode ${id}`);
    const headers = new Headers(req.headers);
    headers.set('X-KM-Episode-Id', eid);
    return env.EPISODE_ROOM.get(env.EPISODE_ROOM.idFromName(eid)).fetch(new Request(req.url, { headers }));
  });

  // A take the Mac or iPad recorded outside the live room (the reaction): its times and where its files went.
  router.post('/st/studio/episodes/:id/takes', async (req, env, { id }) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const eid = await resolveId(env.DB_ST, id);
    if (!(await env.DB_ST.prepare(`SELECT 1 FROM st_episode WHERE id = ?`).bind(eid).first())) return notFound(`episode ${id}`);
    const b = (await req.json().catch(() => ({}))) as { mark_at?: string; cut_at?: string; kind?: string; folder?: string; files?: string[]; timeline?: string; note?: string };
    if (!b.mark_at) return badRequest('mark_at is required');
    const n = await env.DB_ST.prepare(`SELECT COALESCE(MAX(take_no), 0) + 1 AS n FROM st_take WHERE episode_ref = ?`).bind(eid).first<{ n: number }>();
    const tid = `TAKE:${eid}:${n?.n ?? 1}:${Date.now().toString(36)}`;
    await env.DB_ST.prepare(`INSERT INTO st_take (id, episode_ref, take_no, mark_at, cut_at, devices_json, status) VALUES (?, ?, ?, ?, ?, ?, 'kept')`)
      .bind(tid, eid, n?.n ?? 1, b.mark_at, b.cut_at ?? null,
        JSON.stringify({ kind: b.kind ?? 'reaction', folder: b.folder ?? null, files: b.files ?? [], timeline: b.timeline ?? null, note: b.note ?? null })).run();
    return ok({ id: tid, take_no: n?.n ?? 1 });
  });

  // Takes: what the live room recorded, with markers (Claude and the Mac's marker export read this).
  router.get('/st/studio/episodes/:id/takes', async (req, env, { id }) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const eid = await resolveId(env.DB_ST, id);
    const takes = await env.DB_ST.prepare(`SELECT * FROM st_take WHERE episode_ref = ? ORDER BY take_no`).bind(eid).all();
    const markers = await env.DB_ST.prepare(
      `SELECT m.* FROM st_take_marker m JOIN st_take t ON t.id = m.take_ref WHERE t.episode_ref = ? ORDER BY m.take_ref, m.seq`).bind(eid).all();
    return ok({ id: eid, takes: (takes.results ?? []).map((t) => ({ ...t, markers: (markers.results ?? []).filter((m) => m['take_ref'] === t['id']) })) });
  });
}
