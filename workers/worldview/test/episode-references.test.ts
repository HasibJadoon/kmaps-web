// An episode's references hub: only what is filed to it, one section per kind, videos as YouTube cards, our pages last.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { referencesHub, youtubeId, clipsBySource } from '../src/lib/episode-references';

const src = (id: string, type: string, extra: Record<string, unknown> = {}, clips = 0, year: number | null = null) =>
  ({ id, title: id, source_type: type, url: null, published_year: year, meta_json: JSON.stringify(extra), role: null, clips });
const page = (id: string, seq: number) => ({ id, title: id, key: id, subtitle: null, icon: null, kind: 'Episode page', seq, minutes: 3, link: `reader:${id}` });

test('sections by kind in order, videos with thumbnails, our docs last, chips count each', () => {
  const hub = referencesHub('EP:x', [
    src('b1', 'book', { creator: 'Harari', uses: { 'EP:x': 'humans as gods' } }, 0, 2016),
    src('v1', 'video', { video_id: 'KpVv09iy66g', creator: 'Friedman', duration_min: 41 }, 3, 2023),
    src('v2', 'video', { video_id: '_A7pFcnHVoo' }, 0, 2020),
    src('v1', 'video', { video_id: 'KpVv09iy66g' }, 3),
    src('p1', 'podcast', {}),
    src('x1', 'artwork', {}),
  ], [page('pg2', 2), page('pg1', 1)], { title: 'References', lede: 'Only what this episode uses' });
  assert.deepEqual(hub.sections.map((s) => s.key), ['video', 'podcast', 'book', 'link', 'doc']);
  const v = hub.sections[0];
  assert.equal(v.layout, 'video');
  assert.deepEqual(v.items.map((i) => i.id), ['v1', 'v2'], 'played first, no duplicates');
  assert.equal(v.items[0].thumb, 'https://i.ytimg.com/vi/KpVv09iy66g/hqdefault.jpg');
  assert.equal(v.items[0].url, 'https://www.youtube.com/watch?v=KpVv09iy66g');
  assert.equal(v.items[0].line, '2023 · 41 min · 3 clips');
  assert.equal(hub.sections[2].items[0].why, 'humans as gods');
  assert.equal(v.items[0].web, 'https://www.youtube.com/watch?v=KpVv09iy66g');
  assert.deepEqual(hub.sections[4].items.map((i) => i.id), ['pg1', 'pg2']);
  assert.deepEqual(hub.chips.map((c) => [c.key, c.count]), [['all', 7], ['video', 2], ['podcast', 1], ['book', 1], ['link', 1], ['doc', 2]]);
  assert.equal(hub.lede, 'Only what this episode uses');
});

test('a YouTube id from meta or from the link', () => {
  assert.equal(youtubeId({}, 'https://youtu.be/o3klxw1mNV8'), 'o3klxw1mNV8');
  assert.equal(youtubeId({}, 'https://www.youtube.com/watch?v=o3klxw1mNV8&t=3'), 'o3klxw1mNV8');
  assert.equal(youtubeId({ video_id: 'abc' }, null), 'abc');
  assert.equal(youtubeId({}, 'https://example.com'), null);
});

test('a video whose script is loaded opens in the talk reader, YouTube kept as the way out', () => {
  const hub = referencesHub('EP:x', [{ ...src('v1', 'video', { video_id: 'o3klxw1mNV8' }, 3), talk: 'corp:t' }], [], null);
  const c = hub.sections[0].items[0];
  assert.equal(c.url, 'com.kmaps.app://wv/unit/corp%3At');
  assert.equal(c.web, 'https://www.youtube.com/watch?v=o3klxw1mNV8');
  assert.equal(c.badge, 'Player and script');
});

test('a video carries the clips this episode plays, in key order; books are cards', () => {
  const clips = clipsBySource([
    { source_id: 'v1', title: 'Clip 1B · hero', meta_json: JSON.stringify({ key: '1B', from: '10:18', to: '12:48', youtube: 'abc', use: 'main clip' }) },
    { source_id: 'v1', title: 'Clip 1A · eat', meta_json: JSON.stringify({ key: '1A', from: '07:58', to: '10:02', youtube: 'abc' }) },
    { source_id: 'v1', title: 'broken', meta_json: JSON.stringify({ key: '1C', from: 'x', to: '10:02', youtube: 'abc' }) },
  ]);
  assert.deepEqual(clips.get('v1')!.map((c) => [c.key, c.start, c.end, c.seconds]), [['1A', 478, 602, 124], ['1B', 618, 768, 150]]);
  assert.equal(clips.get('v1')![1].use, 'main clip');
  const hub = referencesHub('EP:x', [{ ...src('v1', 'video', { video_id: 'abc' }, 2), clip_list: clips.get('v1') }, src('b1', 'book')], [], null);
  assert.equal(hub.sections[0].items[0].clips!.length, 2);
  assert.equal(hub.sections[1].layout, 'card');
  assert.equal(hub.sections[1].items[0].clips, undefined);
});
