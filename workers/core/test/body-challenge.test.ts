import { test } from 'node:test';
import assert from 'node:assert/strict';
import { habits, pillars, ROW_TINTS } from '../src/routes/body-challenge';
import type { FocusPrayer } from '../src/routes/body-prayer';

const p = (key: string, prayed: boolean, rating: FocusPrayer['rating'] = null, state = 'open'): FocusPrayer =>
  ({ key, label: key, label_ar: null, state, status: null, prayed, rating, starts_at: null, ends_at: null, time_label: '' });

test('a day is four pillars: prayers, exercise, meal, Qurʾān', () => {
  const five = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map((k, i) => p(k, true, i < 2 ? 'full' : 'fard'));
  const ps = pillars(five, { minutes: 30, kind: 'walk' }, { kcal: 900 }, true);
  assert.deepEqual(ps.map((x) => x.key), ['prayer', 'quran', 'exercise', 'meal']);
  assert.ok(ps.every((x) => x.done));
  assert.equal(ps[0]!.line, '5 of 5 · 2 in full');
  assert.deepEqual(ps[0]!.dots!.map((d) => d.way), ['full', 'full', 'fard', 'fard', 'fard']);
});

test('nothing done: each pillar says what to do', () => {
  const ps = pillars([p('fajr', false, null, 'missed'), p('dhuhr', false)], null, null, false);
  assert.ok(ps.every((x) => !x.done));
  assert.equal(ps[0]!.dots![0]!.way, 'missed');
  assert.ok(ps.every((x) => x.action === null));
  assert.equal(ps[3]!.action, null);
  assert.equal(ps[3]!.line, 'Not yet');
  assert.equal(ps[0]!.dots![0]!.can, true);
  assert.equal(ps[0]!.dots![0]!.note, 'Missed · make it up');
});

test('ten row colours, one a row of ten', () => assert.equal(ROW_TINTS.length, 10));

test('each habit is its own chain: run now, best run, days kept', () => {
  const day = (q: boolean, e: boolean, future = false) => ({ future, four: [
    { key: 'prayer', label: 'Salah', done: false }, { key: 'quran', label: 'Qurʾān', done: q },
    { key: 'exercise', label: 'Exercise', done: e }, { key: 'meal', label: 'Meal', done: false }] });
  const h = habits([day(true, true), day(true, false), day(false, true), day(true, true), day(true, true), day(false, false, true)], true);
  const q = h.find((x) => x.key === 'quran')!, e = h.find((x) => x.key === 'exercise')!;
  assert.deepEqual([q.streak, q.best, q.count, q.of], [2, 2, 4, 5]);
  assert.deepEqual([e.streak, e.best, e.count], [3, 3, 4]);
  assert.equal(q.chain!.length, 5);
  assert.equal(habits([day(true, true)], false)[0]!.chain, null);
});

test('the audit: each entry as logged', () => {
  const ps = pillars([], { minutes: 30, kind: 'walk', items: [{ text: 'Walk · 30 min' }] }, { kcal: 620, items: [{ text: 'Rice · 620 kcal' }] },
    [{ text: 'Ghāfir 40:1–9' }], 1500);
  assert.equal(ps[1]!.line, 'Ghāfir 40:1–9');
  assert.equal(ps[2]!.entries[0]!.text, 'Walk · 30 min');
  assert.deepEqual(ps[3]!.meter, { value: 620, goal: 1500, unit: 'kcal' });
});
