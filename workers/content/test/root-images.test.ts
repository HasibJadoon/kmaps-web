import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rootImages } from '../src/routes/essays';

test('root pictures: the presentation doc\'s own first, then the essay\'s, each once', () => {
  const meta = JSON.stringify({ images: [{ alt: 'scene', url: '/a.jpg' }, { alt: 'no url' }] });
  assert.deepEqual(rootImages(meta, 'x\n::image[one](/a.jpg)\n::image[two](/b.jpg)\n'), [{ alt: 'scene', url: '/a.jpg' }, { alt: 'two', url: '/b.jpg' }]);
});

test('root pictures: an essay alone gives its own, and nothing or a broken meta gives none', () => {
  assert.deepEqual(rootImages(null, '::image[one](/a.jpg)'), [{ alt: 'one', url: '/a.jpg' }]);
  assert.deepEqual(rootImages('{broken', null), []);
  assert.deepEqual(rootImages('{"parts":null}', undefined), []);
});
