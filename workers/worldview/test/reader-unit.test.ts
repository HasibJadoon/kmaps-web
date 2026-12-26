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
  assert.equal(readsInReader({ passages: [p({ en: 'x' })] }), false);
  assert.equal(readsInReader({ passages: [p({ rtl: true })] }), false);
  assert.equal(readsInReader({ passages: [p({ prose: false })] }), false);
  assert.equal(readsInReader({ passages: [p()], video: { id: 'v' } }), false);
});

test('a long chapter names its next window', () => {
  const d = readerUnit({ id: 'c:u1', work: 'W', title: 'T', passages: [p()], next_from: 7, next: { id: 'c:u2', title: 'N' } })!;
  assert.equal(d.more!.path, 'reader/unit/c%3Au1?from=7');
  assert.equal(d.next!.path, 'reader/unit/c%3Au2');
});
