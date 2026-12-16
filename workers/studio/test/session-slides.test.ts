import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EpisodeSession } from '../src/session.do';

// Two devices in the room (the host and Ali, a viewer): either moves the slides, the other is told, and a late join finds them.
function room() {
  const store = new Map<string, unknown>();
  const sent: Record<string, string[]> = { host: [], ali: [] };
  const mk = (name: string) => ({ name, send: (d: string) => { sent[name].push(d); } });
  const host = mk('host'), ali = mk('ali');
  const state = {
    storage: { get: async (k: string) => store.get(k), put: async (k: string, v: unknown) => { store.set(k, v); } },
    setWebSocketAutoResponse() {}, getWebSockets: () => [host, ali], getTags: (ws: { name: string }) => (ws.name === 'host' ? ['host'] : ['viewer']),
  } as unknown as DurableObjectState;
  return { r: new EpisodeSession(state, {} as never), host: host as unknown as WebSocket, ali: ali as unknown as WebSocket, sent, store };
}

test('a viewer moves the slides and the host follows; the mover is not echoed', async () => {
  const { r, ali, sent, store } = room();
  await r.webSocketMessage(ali, JSON.stringify({ t: 'go', scene: 4, beat: 2, id: 'S:4' }));
  assert.deepEqual(store.get('slidePlace'), { scene: 4, beat: 2, id: 'S:4' });
  assert.deepEqual(JSON.parse(sent.host[0]), { t: 'at', scene: 4, beat: 2, id: 'S:4', here: 2 });
  assert.equal(sent.ali.length, 0);
});

test('the same place twice is not sent again', async () => {
  const { r, ali, host, sent } = room();
  await r.webSocketMessage(ali, JSON.stringify({ t: 'go', scene: 1, beat: 0 }));
  await r.webSocketMessage(host, JSON.stringify({ t: 'go', scene: 1, beat: 0 }));
  assert.equal(sent.host.length + sent.ali.length, 1);
});

import { filmsOnPhones } from '../src/studio/model';

test('a channel listed in flow.slides_room films on the phones, Qurʾān and Worldview alike; others keep the recorder', () => {
  const reg = { tokens: [{ key: 'flow.slides_room', kind: 'flow', value: 'SHOW:dozawiya' }],
    series: [{ id: 'SER:wv', show_ref: 'SHOW:dozawiya' }, { id: 'SER:qr', show_ref: 'SHOW:burhan' }],
    shows: [{ id: 'SHOW:dozawiya', label_key: 'x' }, { id: 'SHOW:burhan', label_key: 'y' }], labels: {} } as never;
  const ep = (series_ref: string, scenes_ref: string | null) => ({ ep: { id: 'EP:1', series_ref, scenes_ref, show_ref: null } }) as never;
  assert.equal(filmsOnPhones(reg, ep('SER:wv', 'CM:DOC:1')), true);
  assert.equal(filmsOnPhones(reg, ep('SER:qr', 'CM:DOC:1')), false);
  assert.equal(filmsOnPhones(reg, ep('SER:wv', null)), true);
});

test('a code room keeps its episode and who opened it (Studio episodes have no sessions row)', async () => {
  const { r } = room();
  assert.deepEqual(await (await r.fetch(new Request('https://room/kv'))).json(), { episode: null, code: null, host: null });
  await r.fetch(new Request('https://room/kv', { method: 'PUT', body: JSON.stringify({ episode: 'EP:dz-wv:001', code: 'ABC123', host: 'U:1' }) }));
  assert.deepEqual(await (await r.fetch(new Request('https://room/kv'))).json(), { episode: 'EP:dz-wv:001', code: 'ABC123', host: 'U:1' });
});
