// Who a note is shared with. A note is its author's (cm_notes.core_user_ref); one with visibility 'workspace' and a
// workspace_ref is also read by that workspace's active members — core decides who they are, not this worker. The
// caller's own sign-in (the gateway passes the Authorization header through) asks core for the caller's circles only,
// so one person can never learn another's.
import type { ContentEnv } from './env';

export interface Circle {
  id: string;
  title: string;
  members: Array<{ id: string; name: string }>;
}

/** The caller's workspaces and their people; none when core can't be asked (then only the caller's own notes show). */
export async function circlesOf(req: Request, env: ContentEnv): Promise<Circle[]> {
  const auth = req.headers.get('Authorization');
  if (!env.CORE || !auth) return [];
  try {
    const res = await env.CORE.fetch(new Request('https://km-core/core/workspaces/mine/people', { headers: { Authorization: auth } }));
    if (!res.ok) return [];
    const body = (await res.json()) as { data?: Circle[] };
    return Array.isArray(body.data) ? body.data : [];
  } catch {
    return [];
  }
}

/** "The caller's own, or shared into one of their workspaces", as SQL over cm_notes (alias-free) and its params. */
export function visibleTo(user: string, circles: Circle[], col = ''): { sql: string; params: unknown[] } {
  const ws = circles.map((c) => c.id);
  if (!ws.length) return { sql: `${col}core_user_ref = ?`, params: [user] };
  return {
    sql: `(${col}core_user_ref = ? OR (${col}visibility = 'workspace' AND ${col}workspace_ref IN (${ws.map(() => '?').join(', ')})))`,
    params: [user, ...ws],
  };
}

/** Everyone the caller can see notes from, by id: themself and their workspaces' people. */
export function peopleOf(user: string, circles: Circle[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const c of circles) for (const m of c.members) out.set(m.id, m.name);
  return out;
}
