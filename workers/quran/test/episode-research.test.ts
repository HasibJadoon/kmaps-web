import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sourcesOf, qrPageLink } from '../src/routes/episode-research';
import { referencesHub } from '../../shared/src/episode-references';

test('a Qurʾān episode draws the same hub as Worldview: its sources from the pages, once each', () => {
  const metas = [
    { sources: [{ id: 'tafsir:ibn-ashur', title: 'al-Taḥrīr wa-l-Tanwīr', source_type: 'book', by: 'Ibn ʿĀshūr', why: 'The four names of 40:2–3' }] },
    { sources: [{ id: 'tafsir:ibn-ashur', title: 'dup', source_type: 'book' },
      { id: 'yt:abc', title: 'A talk', source_type: 'video', url: 'https://youtu.be/abcdefghijk', clips: [{ key: '1A', start: 10, end: 40, youtube: 'abcdefghijk' }] }] },
  ];
  const src = sourcesOf(metas, 'EP:dz-qr:001');
  assert.equal(src.length, 2);
  assert.equal(src[1].clips, 1);
  const hub = referencesHub('EP:dz-qr:001', src, [{ id: 'qr-page:dz-qr:001:topic', title: 'Topic', key: 'topic', subtitle: null, icon: 'scope',
    kind: 'Topic', seq: 0, minutes: 2, link: qrPageLink('qr-page:dz-qr:001:topic') }], null);
  const book = hub.sections.flatMap((s) => s.items).find((c) => c.id === 'tafsir:ibn-ashur')!;
  assert.equal(book.by, 'Ibn ʿĀshūr');
  assert.equal(book.why, 'The four names of 40:2–3');
  assert.ok(hub.sections.some((s) => s.items.some((c) => c.url?.startsWith('com.kmaps.app://reader/qr/research/page/'))));
});
