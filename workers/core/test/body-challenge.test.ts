import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pillars, ROW_TINTS } from '../src/routes/body-challenge';
import type { FocusPrayer } from '../src/routes/body-prayer';

const p = (key: string, prayed: boolean, rating: FocusPrayer['rating'] = null, state = 'open'): FocusPrayer =>
  ({ key, label: key, label_ar: null, state, status: null, prayed, rating, starts_at: null, ends_at: null, time_label: '' });

test('a day is four pillars: prayers, exercise, meal, Qurʾān', () => {
  const five = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k, i) => p(k, true, i < 2 ? 'full' : 'fard'));
  const ps = pillars(five, { minutes: 30, kind: 'walk' }, { kcal: 900 }, true);
  assert.deepEqual(ps.map((x) => x.key), ['prayer', 'quran', 'exercise', 'meal']);
  assert.ok(ps.every((x) => x.done));
  assert.equal(ps[0]!.line, '5 of 5 · 2 full');
  assert.deepEqual(ps[0]!.dots!.map((d) => d.way), ['full', 'full', 'fard', 'fard', 'fard']);
});

test('nothing done: each pillar says what to do', () => {
  const ps = pillars([p('fajr', false, null, 'missed'), p('dhuhr', false)], null, null, false);
  assert.ok(ps.every((x) => !x.done));
  assert.equal(ps[0]!.dots![0]!.way, 'missed');
  assert.equal(ps[2]!.action, 'exercise');
  assert.equal(ps[3]!.action, null);
  assert.equal(ps[3]!.line, 'Send Claude a photo');
  assert.equal(ps[0]!.action, 'prayers');
  assert.equal(ps[0]!.dots![0]!.can, true);
  assert.equal(ps[0]!.dots![0]!.note, 'Missed · make it up');
});

test('ten row colours, one a row of ten', () => assert.equal(ROW_TINTS.length, 10));
