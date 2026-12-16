import type { Router } from '../../../shared/src/router';
import {
  ok, created, badRequest, notFound, unauthorized, forbidden,
} from '../../../shared/src/response';
import type { StudioEnv } from '../env';
import { EpisodeRepo } from '../repositories/episode.repo';
import { SessionRepo } from '../repositories/session.repo';
import { actorRef } from '../auth';
import { randomCode } from '../../../shared/src/ulid';

/// Studio episodes (st_episode) open a code room without a sessions row (st_sessions belongs to the older st_episodes):
/// one Durable Object per code keeps its episode and who opened it, and one per episode keeps its live code.
type Kv = { episode: string | null; code: string | null; host: string | null };
const codeRoom = (env: StudioEnv, code: string) => env.EPISODE_SESSION.get(env.EPISODE_SESSION.idFromName(`code:${code}`));
const episodeCode = (env: StudioEnv, id: string) => env.EPISODE_SESSION.get(env.EPISODE_SESSION.idFromName(`episode-code:${id}`));
const kvGet = async (stub: DurableObjectStub): Promise<Kv> => (await stub.fetch(new Request('https://room/kv'))).json() as Promise<Kv>;
const kvPut = (stub: DurableObjectStub, body: Partial<Kv>) => stub.fetch(new Request('https://room/kv', { method: 'PUT', body: JSON.stringify(body) }));
const studioEpisode = (env: StudioEnv, id: string) =>
  env.DB_ST.prepare(`SELECT title_en FROM st_episode WHERE id = ?`).bind(id).first<{ title_en: string }>();


export function sessionRoutes(router: Router<StudioEnv>) {

  router.post('/st/episodes/:id/sessions', async (req, env, { id }) => {
    const user = actorRef(req);
    if (!user) return unauthorized('Authenticated user required');

    const episodeRepo = new EpisodeRepo(env.DB_ST);
    const episode = await episodeRepo.findEpisode(id);
    if (!episode) {
      // a Studio episode: its live code if it has one, else a new one
      if (!(await studioEpisode(env, id))) return notFound(`episode ${id}`);
      const kept = await kvGet(episodeCode(env, id));
      let code = kept.code;
      if (!code) {
        for (let i = 0; i < 6 && !code; i++) {
          const c = randomCode();
          if (!(await new SessionRepo(env.DB_ST).findByCode(c)) && !(await kvGet(codeRoom(env, c))).episode) code = c;
        }
        if (!code) return badRequest('Could not allocate a room code');
        await kvPut(codeRoom(env, code), { episode: id, code, host: user });
        await kvPut(episodeCode(env, id), { episode: id, code });
      }
      return created({ session_id: `code:${code}`, room_code: code, episode_id: id, status: 'live', host: true });
    }
    if (episode.core_user_ref !== user) return forbidden('Only the owner can start a session');

    const sessionRepo = new SessionRepo(env.DB_ST);
    let session = await sessionRepo.findLiveByEpisode(id);
    if (!session) {
      session = await sessionRepo.create(id, user);
      await episodeRepo.patchEpisode(id, { status: 'live' });
    }
    return created({
      session_id: session.id,
      room_code: session.room_code,
      episode_id: id,
      status: session.status,
      host: true,
    });
  });

  router.get('/st/sessions/:code', async (req, env, { code }) => {
    const user = actorRef(req);
    if (!user) return unauthorized('Authenticated user required');

    const session = await new SessionRepo(env.DB_ST).findByCode(code.toUpperCase());
    if (!session || session.status !== 'live') {
      const kv = await kvGet(codeRoom(env, code.toUpperCase()));
      if (!kv.episode) return notFound(`session ${code}`);
      return ok({ session_id: `code:${kv.code}`, room_code: kv.code, episode_id: kv.episode,
                  episode_title: (await studioEpisode(env, kv.episode))?.title_en ?? 'Episode', status: 'live', host: kv.host === user });
    }

    const episode = await new EpisodeRepo(env.DB_ST).findEpisode(session.episode_ref);
    return ok({
      session_id: session.id,
      room_code: session.room_code,
      episode_id: session.episode_ref,
      episode_title: episode?.title ?? 'Episode',
      status: session.status,
      host: session.core_user_ref === user,
    });
  });

  router.get('/st/sessions/:id/recap', async (req, env, { id }) => {
    const user = actorRef(req);
    if (!user) return unauthorized('Authenticated user required');

    const session = await new SessionRepo(env.DB_ST).findById(id);
    if (!session) return notFound(`session ${id}`);

    let episode: unknown = null;
    let startedAt = session.started_at;
    let endedAt = session.ended_at;
    if (session.snapshot_json) {
      try {
        const snap = JSON.parse(session.snapshot_json) as {
          episode?: unknown; started_at?: string | null; ended_at?: string | null;
        };
        episode = snap.episode ?? null;
        startedAt = snap.started_at ?? startedAt;
        endedAt = snap.ended_at ?? endedAt;
      } catch {  }
    }
    if (!episode) {
      episode = await new EpisodeRepo(env.DB_ST).findAggregate(session.episode_ref);
    }

    return ok({
      session_id: session.id,
      room_code: session.room_code,
      status: session.status,
      started_at: startedAt,
      ended_at: endedAt,
      episode,
    });
  });

  router.get('/st/sessions/:code/live', async (req, env, { code }) => {
    if (req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return badRequest('Expected a WebSocket upgrade request');
    }
    const user = actorRef(req);
    if (!user) return unauthorized('Authenticated user required');

    const session = await new SessionRepo(env.DB_ST).findByCode(code.toUpperCase());
    if (!session || session.status !== 'live') {
      const c = code.toUpperCase();
      const room = codeRoom(env, c);
      const kv = await kvGet(room);
      if (!kv.episode) return notFound(`session ${code}`);
      const headers = new Headers(req.headers);
      headers.set('X-KM-Episode-Id', kv.episode);
      headers.set('X-KM-Session-Id', `code:${c}`);
      headers.set('X-KM-Role', kv.host === user ? 'host' : 'viewer');
      headers.set('X-KM-User-Id', user);
      return room.fetch(new Request(req.url, { method: 'GET', headers }));
    }

    const role = session.core_user_ref === user ? 'host' : 'viewer';
    const headers = new Headers(req.headers);
    headers.set('X-KM-Episode-Id', session.episode_ref);
    headers.set('X-KM-Session-Id', session.id);
    headers.set('X-KM-Role', role);
    headers.set('X-KM-User-Id', user);

    const stub = env.EPISODE_SESSION.get(env.EPISODE_SESSION.idFromName(session.id));
    return stub.fetch(new Request(req.url, { method: 'GET', headers }));
  });
}
