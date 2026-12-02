import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aroundQuote, fold, quotedBody } from '../src/routes/reader-sources';

test('fold drops marks and seats', () => {
  assert.equal(fold('الْحَمْدُ لِلَّهِ').text, 'الحمدلله');
  assert.equal(fold('إِلَىٰ').text, 'الي');
});

test('the cited sentence is set apart, the words in bold', () => {
  const t = 'قال أهل اللغة: الحمد هو الثناء. وقيل: الحمدُ للهِ شكرٌ. والأول أصح.';
  const cut = aroundQuote(t, 'الحمد لله شكر')!;
  assert.ok(cut);
  assert.equal(cut[0], 'قال أهل اللغة: الحمد هو الثناء.');
  assert.match(cut[1], /^وقيل: \*\*الحمدُ للهِ شكرٌ\*\*\.$/);
  assert.equal(cut[2], 'والأول أصح.');
});

test('no quote, no match → plain paragraphs', () => {
  const r = quotedBody(['أ ب', 'ج د'], 'غير موجود');
  assert.equal(r.found, false);
  assert.deepEqual(r.md, ['أ ب', 'ج د']);
  assert.equal(quotedBody(['أ'], null).found, false);
});

test('only the first match is anchored', () => {
  const r = quotedBody(['كلمة هنا.', 'كلمة هنا أيضا.'], 'كلمة');
  assert.equal(r.md.filter((x) => x.includes('{#cited}')).length, 1);
  assert.ok(r.md.some((x) => x.startsWith('> **كلمة**')));
});

test('a heading is never the cited text', () => {
  const r = quotedBody(['### بِسْمِ', '(بسم) جار ومجرور.'], 'بسم');
  assert.equal(r.md[0], '### بِسْمِ');
  assert.equal(r.md[1], '> (**بسم**) جار ومجرور. {#cited}');
});
