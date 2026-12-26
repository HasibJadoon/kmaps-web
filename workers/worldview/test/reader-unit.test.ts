import test from 'node:test';
import assert from 'node:assert/strict';
import { readerUnit, readsInReader, sayBlock, type SayPassage } from '../src/reader-unit';

const p = (over: Partial<SayPassage> = {}): SayPassage => ({
  id: 'c:1.1', cite: '1.1', kind: 'passage', prose: true, rtl: false, en: null, lines: [{ t: 'One two three. Four' }, { t: 'five.' }],
  voices: { en: { path: 'audio/x.m4a', duration: 4, sentences: [{ t: 'One two three.', s: 0, e: 2 }, { t: 'Four five.', s: 2, e: 4 }],
                  words: [[0, 1], [1, 1.5], [1.5, 2], [2, 3], [3, 4]] } }, ...over,
});
const json = (b: string) => JSON.parse(b.split('\n')[1]!);

test('a passage carries its words, and each sentence the word it starts at', () => {
  const s = json(sayBlock(p()));
  assert.deepEqual(s.sentences, [[0, 2, 0], [2, 4, 3]]);
  assert.equal(s.words.length, 5);
  assert.equal(s.audio, '/api/wv/audio/x.m4a');
});

test('word times that do not count up to the text are not sent', () => {
  const v = p(); v.voices!.en!.words = [[0, 1]];
  assert.equal(json(sayBlock(v)).words, null);
});

test('a passage with no recording is the same block, silent', () => {
  assert.equal(json(sayBlock(p({ voices: { en: null } }))).audio, undefined);
});

test('only English prose with no original beside it goes to the one reader', () => {
  assert.equal(readsInReader({ passages: [p()] }), true);
  assert.equal(readsInReader({ passages: [p({ en: 'x' })] }), true);
  assert.equal(readsInReader({ passages: [p({ rtl: true })] }), true);
  assert.equal(readsInReader({ passages: [p({ prose: false })] }), true);
  assert.equal(readsInReader({ passages: [p()], video: { id: 'v' } }), false);
});

test('a long chapter names its next window', () => {
  const d = readerUnit({ id: 'c:u1', work: 'W', title: 'T', passages: [p()], next_from: 7, next: { id: 'c:u2', title: 'N' } })!;
  assert.equal(d.more!.path, 'reader/unit/c%3Au1?from=7');
  assert.equal(d.next!.path, 'reader/unit/c%3Au2');
});

test('an original with its English reads in the one reader, the English in a lane', () => {
  const ar = { id: 'b1', cite: '3.991', kind: 'passage', prose: true, rtl: true, en: 'First para.\nSecond para.', lines: [{ t: '- حدثنا فلان' }] };
  assert.equal(readsInReader({ passages: [ar] }), true);
  const doc = readerUnit({ id: 'u', work: 'W', title: 'T', passages: [ar] })!;
  assert.deepEqual(doc.lanes, ['en']);
  assert.equal(doc.lanesAlone, true);
  const orig = JSON.parse(doc.body.split('```orig\n')[1].split('\n```')[0]);
  assert.deepEqual([orig.id, orig.cite, orig.rtl, orig.verse], ['b1', '3.991', true, false]);
  assert.deepEqual(orig.lines, [['', '- حدثنا فلان']]);
  const verse = JSON.parse(readerUnit({ id: 'u', work: 'W', title: 'T', passages: [{ id: 'v', cite: '1.1', kind: 'passage', prose: false, rtl: false, en: 'Sing.', lines: [{ n: '1', t: 'μῆνιν' }] }] })!.body.split('```orig\n')[1].split('\n```')[0]);
  assert.deepEqual([verse.verse, verse.lines], [true, [['1', 'μῆνιν']]]);
  assert.ok(doc.body.includes('@en First para.') && doc.body.includes('@en Second para.'));
  const voiced = { ...ar, voices: { en: { path: 'audio/x.m4a', duration: 9, sentences: [{ t: 'First para.', s: 0, e: 1 }, { t: 'Second para.', s: 1, e: 2 }], words: [[0, 1], [1, 2], [2, 3], [3, 4]] } } };
  const say = JSON.parse(readerUnit({ id: 'u', work: 'W', title: 'T', passages: [voiced] })!.body.split('```say\n')[1].split('\n```')[0]);
  assert.equal(say.lane, 'en');
  assert.deepEqual(say.paras, ['First para.', 'Second para.']);
  assert.equal(say.words.length, 4);
});
