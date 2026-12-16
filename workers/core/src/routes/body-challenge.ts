// ── The 100-day challenge (owner 2026-12-17): four things a day — the five prayers (full, or farḍ only), exercise,
// the meal logged with Claude, and Qurʾān — on a grid of 100 numbered days, a row of ten in each colour (as on the
// owner's lock screen). A day is ticked when all four are done.
//
//   (in) GET  /core/body/focus?view=today     answers with `challenge` when the plan's body_mode row has one
//        POST /core/body/quran {done?}        today's Qurʾān ticked (done:false unticks it)
//
// The challenge lives in the plan's body_mode row: `challenge: {start, days, title}` — no new table. Qurʾān ticks sit in
// core_body_routine_done (item_key 'quran'), the per-day carrier the focus routine no longer uses for moves.

import type { Router } from '../../../shared/src/router';
import { ok } from '../../../shared/src/response';
import { query, execute } from '../../../shared/src/db';
import { requireAuth } from '../../../shared/src/auth';
import { readJsonObject } from '../../../shared/src/validate';
import type { CoreEnv } from '../env';
import { addDays, dayOf, profileMode } from './body-mode';
import type { FocusPrayer } from './body-prayer';

export type Challenge = { start: string; days?: number; title?: string };

/** One colour a row of ten: red, red, orange, green, deep green, teal, blue, indigo, violet, gold. */
export const ROW_TINTS = ['#C8342B', '#B92D2A', '#D97A1E', '#3F9A2E', '#1F6B2A', '#1E5468', '#2340B8', '#2A2C9E', '#6A2FA0', '#C9A227'];

/** Prayers, exercise, meal, Qurʾān for one day: what is done, and the words for each. */
export function pillars(ps: FocusPrayer[], exercised: { minutes: number; kind: string } | null, meal: { kcal: number } | null,
                        quran: boolean) {
  const prayed = ps.filter((p) => p.prayed).length;
  const full = ps.filter((p) => p.rating === 'full').length;
  const of = ps.length || 5;
  return [
    { key: 'prayer', label: 'Prayers', icon: 'moon.stars.fill', done: prayed >= of,
      line: prayed ? `${prayed} of ${of}${full ? ` · ${full} full` : ''}` : `0 of ${of}`,
      dots: ps.map((p) => ({ key: p.key, label: p.label, way: p.prayed ? (p.rating === 'full' ? 'full' : 'fard') : p.state === 'missed' ? 'missed' : null })) },
    { key: 'exercise', label: 'Exercise', icon: 'figure.walk', done: !!exercised,
      line: exercised ? `${exercised.minutes} min ${exercised.kind === 'walk' ? 'walk' : exercised.kind}` : 'Not yet', action: exercised ? null : 'exercise' },
    { key: 'meal', label: 'Meal log', icon: 'fork.knife', done: !!meal,
      line: meal ? `${meal.kcal} kcal · logged with Claude` : 'Send Claude a photo' },
    { key: 'quran', label: 'Qurʾān', icon: 'book.fill', done: quran,
      line: quran ? 'Read today' : 'Tap when you have read', action: 'quran' },
  ];
}

/** The challenge as the app draws it: today's number, the four pillars, and the grid of days. */
export async function challengeView(env: CoreEnv, me: string, ch: Challenge, today: string, pday: string,
                                    prDays: Map<string, FocusPrayer[]>) {
  const total = ch.days && ch.days > 0 && ch.days <= 366 ? ch.days : 100;
  const end = addDays(ch.start, total - 1);
  const [ex, meals, qr] = await Promise.all([
    query<{ on_date: string; kind: string; minutes: number | null }>(env.DB_CORE,
      `SELECT on_date, kind, minutes FROM core_body_exercise WHERE owner_ref = ? AND on_date BETWEEN ? AND ? ORDER BY on_date`, [me, ch.start, end]),
    query<{ on_date: string; kcal: number }>(env.DB_CORE,
      `SELECT on_date, SUM(kcal) AS kcal FROM core_body_meal WHERE owner_ref = ? AND on_date BETWEEN ? AND ? GROUP BY on_date`, [me, ch.start, end]),
    query<{ on_date: string }>(env.DB_CORE,
      `SELECT on_date FROM core_body_routine_done WHERE owner_ref = ? AND item_key = 'quran' AND on_date BETWEEN ? AND ?`, [me, ch.start, end]),
  ]);
  const exOn = new Map<string, { minutes: number; kind: string }>();
  for (const e of ex) {
    const had = exOn.get(e.on_date);
    exOn.set(e.on_date, { minutes: (had?.minutes ?? 0) + (e.minutes ?? 0), kind: had ? 'exercise' : e.kind });
  }
  const mealOn = new Map(meals.map((m) => [m.on_date, { kcal: Math.round(m.kcal) }]));
  const quranOn = new Set(qr.map((q) => q.on_date));
  const of = (d: string) => pillars(prDays.get(d === today ? pday : d) ?? [], exOn.get(d) ?? null, mealOn.get(d) ?? null, quranOn.has(d));
  const days = Array.from({ length: total }, (_, i) => {
    const d = addDays(ch.start, i);
    const future = d > today;
    const ps = future ? [] : of(d);
    const score = ps.filter((p) => p.done).length;
    return { n: i + 1, date: d, tint: ROW_TINTS[Math.floor(i / 10) % ROW_TINTS.length]!, today: d === today, future,
             score, done: score === 4, state: future ? 'future' : score === 4 ? 'done' : d === today ? 'today' : score ? 'partial' : 'missed' };
  });
  const dayN = today < ch.start ? 0 : Math.min(total, days.findIndex((x) => x.date === today) + 1 || total);
  const done = days.filter((x) => x.done).length;
  let run = 0;
  for (let i = (days[dayN - 1]?.done ? dayN - 1 : dayN - 2); i >= 0 && days[i]!.done; i--) run++;
  const todays = today >= ch.start && today <= end ? of(today) : [];
  return {
    title: ch.title ?? `${total} days`, start: ch.start, end, of: total, day: dayN,
    headline: dayN ? `Day ${dayN} of ${total}` : `Starts ${ch.start}`,
    line: [`${done} day${done === 1 ? '' : 's'} complete`, run ? `${run} in a row` : null].filter(Boolean).join(' · '),
    done, run, today: todays, today_score: todays.filter((p) => p.done).length, days,
  };
}

export function bodyChallengeRoutes(router: Router<CoreEnv>) {
  router.post('/core/body/quran', async (req, env) => {
    const ctx = await requireAuth(req, env.JWT_SECRET);
    if (ctx instanceof Response) return ctx;
    const b = await readJsonObject(req) ?? {};
    const { tz } = await profileMode(env, ctx.userId);
    const today = dayOf(new Date(), tz);
    if (b.done === false) {
      await execute(env.DB_CORE, `DELETE FROM core_body_routine_done WHERE owner_ref = ? AND on_date = ? AND item_key = 'quran'`, [ctx.userId, today]);
    } else {
      await execute(env.DB_CORE, `INSERT OR IGNORE INTO core_body_routine_done (owner_ref, on_date, item_key) VALUES (?, ?, 'quran')`, [ctx.userId, today]);
    }
    return ok({ date: today, quran: b.done !== false });
  });
}
