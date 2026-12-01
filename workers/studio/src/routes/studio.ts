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
import { card, domainPage, episodePage, manifest, reactPage, nowPage, pipelinePage, runPage, sceneParams, seriesPage, studyPage } from '../studio/model';

const opts = (req: Request) => {
  const sp = new URL(req.url).searchParams;
  return { platform: sp.get('platform') ?? 'ios', locale: sp.get('locale') ?? 'en' };
};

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

  router.get('/st/studio/series/:id', async (req, env, { id }) => {
    if (!actorRef(req)) return unauthorized('Authenticated user required');
    const o = opts(req);
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST)]);
    if (!reg.series.some((s) => s.id === id)) return notFound(`series ${id}`);
    return ok(seriesPage(reg, id, eps, o.platform));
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
    const [reg, eps] = await Promise.all([loadRegistry(env.DB_ST, o.locale), loadEpisodes(env.DB_ST)]);
    if (!reg.series.some((s) => s.id === id)) return notFound(`series ${id}`);
    type Passage = { passage_no: number; ayah_from: number; ayah_to: number; title: string | null; title_short?: string | null; name_en: string | null; name_ar: string | null };
    let passages: Passage[] = [];
    if (surah && env.QR) {
      const r = await env.QR.fetch(`https://km-quran/qr/study/surahs/${surah}/passages`).catch(() => null);
      passages = r && r.ok ? (((await r.json()) as { data?: Passage[] }).data ?? []) : [];
    }
    const p = pno ? passages.find((x) => x.passage_no === pno) : undefined;
    const qs = new URLSearchParams();
    if (surah) qs.set('surah', String(surah));
    if (p) { qs.set('from', String(p.ayah_from)); qs.set('to', String(p.ayah_to)); }
    const rr = env.QR ? await env.QR.fetch(`https://km-quran/qr/roots/in?${qs}`).catch(() => null) : null;
    const roots = rr && rr.ok ? (((await rr.json()) as { data?: { roots: Array<{ root: string; n: number; first: string }> } }).data?.roots ?? []) : [];
    const mine = eps.filter((b) => b.ep.series_ref === id && b.ep.status === 'active');
    const filmed = new Map(mine.filter((b) => b.ep.kind === 'long' && b.ep.title_ar).map((b) => [b.ep.title_ar!, b]));
    return ok({
      series: id, surah, passage: p ? p.passage_no : null,
      surah_name: passages[0] ? { en: passages[0].name_en, ar: passages[0].name_ar } : null,
      passages: passages.map((x) => ({ no: x.passage_no, from: x.ayah_from, to: x.ayah_to, label: x.title_short ?? x.title ?? `${x.ayah_from}–${x.ayah_to}` })),
      total: roots.length, filmed: roots.filter((r) => filmed.has(r.root)).length,
      roots: roots.map((r) => {
        const b = filmed.get(r.root);
        return { root: r.root, n: r.n, first: r.first,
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
    return ok(episodePage(reg, b, o.platform, eps));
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
    const slugs = b.resources.filter((r) => r.group_key === 'tafsir' && r.url?.startsWith('com.kmaps.app://essay/'))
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
