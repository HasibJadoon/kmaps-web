// ── The 100-day challenge (owner 2026-12-17): four things a day — the five prayers (full, or farḍ only), exercise,
// the meal logged with Claude, and Qurʾān — on a grid of 100 numbered days, a row of ten in each colour (as on the
// owner's lock screen). A day is ticked when all four are done.
//
//   (in) GET  /core/body/focus?view=today     answers with `challenge` when the plan's body_mode row has one
//        POST /core/body/quran {done?}        today's Qurʾān ticked (done:false unticks it)
//        POST /core/body/exercise {kind, minutes}   any exercise, any number a day
//        POST /core/body/meal {title, kcal?}  a meal noted by hand (Claude adds kcal later)
//
// The challenge lives in the plan's body_mode row: `challenge: {start, days, title}` — no new table. Qurʾān ticks sit in
// core_body_routine_done (item_key 'quran'), the per-day carrier the focus routine no longer uses for moves.

import type { Router } from '../../../shared/src/router';
import { ok, err } from '../../../shared/src/response';
import { query, queryOne, execute } from '../../../shared/src/db';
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
      action: 'prayers',
      // each prayer as the log sheet lists it: its time, and whether it can be logged now (its time has come, not yet logged)
      dots: ps.map((p) => ({ key: p.key, label: p.label, way: p.prayed ? (p.rating === 'full' ? 'full' : 'fard') : p.state === 'missed' ? 'missed' : null,
        time: p.time_label || null, can: !p.prayed && p.state !== 'not_yet' && p.state !== 'passed',
        note: p.prayed ? (p.rating === 'full' ? 'Prayed in full' : 'Prayed · farḍ only') : p.state === 'not_yet' ? `Not yet · ${p.time_label}`
          : p.state === 'missed' ? 'Missed · make it up' : p.state === 'in_progress' ? 'Praying now' : 'Open now' })) },
    { key: 'exercise', label: 'Exercise', icon: 'figure.walk', done: !!exercised, action: 'exercise',
      line: exercised ? `${exercised.minutes} min ${exercised.kind === 'walk' ? 'walk' : exercised.kind} · tap to add` : 'Tap to log' },
    { key: 'meal', label: 'Meal log', icon: 'fork.knife', done: !!meal, action: 'meal',
      line: meal ? (meal.kcal ? `${meal.kcal} kcal` : 'Logged · Claude adds kcal') : 'Tap to log · or send Claude a photo' },
    { key: 'quran', label: 'Qurʾān', icon: 'book.fill', done: quran,
      line: quran ? 'Read today' : 'Tap when you have read', action: 'quran' },
  ];
}

type Ledger = { ex: Map<string, { minutes: number; kind: string }>; meal: Map<string, { kcal: number }>; quran: Set<string>;
                steps: Map<string, { steps: number; km: number | null }> };

/** Everything logged between two days, but the prayers (those come from focusPrayers). */
export async function ledger(env: CoreEnv, me: string, from: string, to: string): Promise<Ledger> {
  const [ex, meals, qr, st] = await Promise.all([
    query<{ on_date: string; kind: string; minutes: number | null }>(env.DB_CORE,
      `SELECT on_date, kind, minutes FROM core_body_exercise WHERE owner_ref = ? AND on_date BETWEEN ? AND ? ORDER BY on_date`, [me, from, to]),
    query<{ on_date: string; kcal: number }>(env.DB_CORE,
      `SELECT on_date, SUM(kcal) AS kcal FROM core_body_meal WHERE owner_ref = ? AND on_date BETWEEN ? AND ? GROUP BY on_date`, [me, from, to]),
    query<{ on_date: string }>(env.DB_CORE,
      `SELECT on_date FROM core_body_routine_done WHERE owner_ref = ? AND item_key = 'quran' AND on_date BETWEEN ? AND ?`, [me, from, to]),
    query<{ on_date: string; steps: number; km: number | null }>(env.DB_CORE,
      `SELECT on_date, steps, km FROM core_body_steps WHERE owner_ref = ? AND on_date BETWEEN ? AND ?`, [me, from, to]),
  ]);
  const exOn = new Map<string, { minutes: number; kind: string }>();
  for (const e of ex) {
    const had = exOn.get(e.on_date);
    exOn.set(e.on_date, { minutes: (had?.minutes ?? 0) + (e.minutes ?? 0), kind: had ? 'exercise' : e.kind });
  }
  return { ex: exOn, meal: new Map(meals.map((m) => [m.on_date, { kcal: Math.round(m.kcal) }])), quran: new Set(qr.map((q) => q.on_date)),
           steps: new Map(st.map((x) => [x.on_date, { steps: x.steps, km: x.km }])) };
}

/** One day's four and its steps, as the week, month and 100-day grids show it. */
export function dayFacts(d: string, today: string, pday: string, prDays: Map<string, FocusPrayer[]>, L: Ledger) {
  const future = d > today;
  const ps = future ? [] : pillars(prDays.get(d === today ? pday : d) ?? [], L.ex.get(d) ?? null, L.meal.get(d) ?? null, L.quran.has(d));
  const score = ps.filter((p) => p.done).length;
  const prayer = ps[0];
  return {
    score, done: score === 4,
    state: future ? 'future' : score === 4 ? 'done' : d === today ? 'today' : score ? 'partial' : 'missed',
    four: ps.map((p) => ({ key: p.key, done: p.done })),
    prayed: prayer?.dots?.filter((x) => x.way === 'full' || x.way === 'fard').length ?? 0,
    full: prayer?.dots?.filter((x) => x.way === 'full').length ?? 0,
    steps: L.steps.get(d)?.steps ?? null,
  };
}

/** A stretch of days summed up: complete days, prayers prayed and in full, steps on average. */
export function summary(facts: Array<ReturnType<typeof dayFacts> & { future: boolean }>, stepGoal: number) {
  const past = facts.filter((f) => !f.future);
  const stepDays = past.filter((f) => f.steps != null);
  const avg = stepDays.length ? Math.round(stepDays.reduce((a, f) => a + (f.steps ?? 0), 0) / stepDays.length) : null;
  return [
    { key: 'complete', label: 'Days complete', value: `${past.filter((f) => f.done).length}`, of: `${past.length}` },
    { key: 'prayers', label: 'Prayers', value: `${past.reduce((a, f) => a + f.prayed, 0)}`, of: `${past.length * 5}`,
      note: `${past.reduce((a, f) => a + f.full, 0)} in full` },
    { key: 'steps', label: 'Steps a day', value: avg != null ? avg.toLocaleString('en-GB') : '—', of: stepGoal.toLocaleString('en-GB'),
      note: `${stepDays.filter((f) => (f.steps ?? 0) >= stepGoal).length} days at goal` },
    { key: 'quran', label: 'Qurʾān', value: `${past.filter((f) => f.four[3]?.done).length}`, of: `${past.length}` },
  ];
}

/** The challenge as the app draws it: today's number, the four pillars, and the grid of days. */
export async function challengeView(env: CoreEnv, me: string, ch: Challenge, today: string, pday: string,
                                    prDays: Map<string, FocusPrayer[]>, stepGoal = 8000) {
  const total = ch.days && ch.days > 0 && ch.days <= 366 ? ch.days : 100;
  const end = addDays(ch.start, total - 1);
  const L = await ledger(env, me, ch.start, end);
  const days = Array.from({ length: total }, (_, i) => {
    const d = addDays(ch.start, i);
    return { n: i + 1, date: d, tint: ROW_TINTS[Math.floor(i / 10) % ROW_TINTS.length]!, today: d === today, future: d > today,
             ...dayFacts(d, today, pday, prDays, L) };
  });
  const dayN = today < ch.start ? 0 : Math.min(total, days.findIndex((x) => x.date === today) + 1 || total);
  const done = days.filter((x) => x.done).length;
  let run = 0;
  for (let i = (days[dayN - 1]?.done ? dayN - 1 : dayN - 2); i >= 0 && days[i]!.done; i--) run++;
  let best = 0, cur = 0;
  for (const x of days) { cur = x.done ? cur + 1 : 0; best = Math.max(best, cur); }
  const todays = today >= ch.start && today <= end
    ? pillars(prDays.get(pday) ?? [], L.ex.get(today) ?? null, L.meal.get(today) ?? null, L.quran.has(today)) : [];
  return {
    title: ch.title ?? `${total} days`, start: ch.start, end, of: total, day: dayN,
    headline: dayN ? `Day ${dayN} of ${total}` : `Starts ${ch.start}`,
    line: [`${done} day${done === 1 ? '' : 's'} complete`, run ? `${run} in a row` : null].filter(Boolean).join(' · '),
    done, run, best, left: Math.max(0, total - dayN), progress: Math.round((dayN / total) * 1000) / 1000,
    today: todays, today_score: todays.filter((p) => p.done).length, days,
    summary: summary(days, stepGoal),
    log: await logSheet(env),
  };
}

/** What the log sheets offer: the exercise kinds (core_app_label body_exercise) and the usual minutes. */
async function logSheet(env: CoreEnv) {
  const kinds = await query<{ key: string; label: string; icon: string | null }>(env.DB_CORE,
    `SELECT key, label, icon FROM core_app_label WHERE scope = 'body_exercise' ORDER BY sort`);
  return { kinds: kinds.map((k) => ({ key: k.key, label: k.label, icon: k.icon ?? 'figure.mixed.cardio' })), minutes: [10, 15, 20, 30, 45, 60] };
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

  // any exercise, any number a day: {kind, minutes}
  router.post('/core/body/exercise', async (req, env) => {
    const ctx = await requireAuth(req, env.JWT_SECRET);
    if (ctx instanceof Response) return ctx;
    const b = await readJsonObject(req) ?? {};
    const kind = String(b.kind ?? '');
    const k = await queryOne<{ label: string }>(env.DB_CORE, `SELECT label FROM core_app_label WHERE scope = 'body_exercise' AND key = ?`, [kind]);
    if (!k) return err('bad_request', 'No such exercise');
    const minutes = Number(b.minutes);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 600) return err('bad_request', 'Minutes 1–600');
    const { tz } = await profileMode(env, ctx.userId);
    const today = dayOf(new Date(), tz);
    await execute(env.DB_CORE, `INSERT INTO core_body_exercise (id, owner_ref, on_date, kind, title, minutes) VALUES (?, ?, ?, ?, ?, ?)`,
      [crypto.randomUUID(), ctx.userId, today, kind, k.label, minutes]);
    return ok({ date: today, kind, minutes });
  });

  // a meal noted by hand: {title, kcal?}; Claude fills the kcal and nutrients later from the photo or the words
  router.post('/core/body/meal', async (req, env) => {
    const ctx = await requireAuth(req, env.JWT_SECRET);
    if (ctx instanceof Response) return ctx;
    const b = await readJsonObject(req) ?? {};
    const title = String(b.title ?? '').trim().slice(0, 200);
    if (!title) return err('bad_request', 'What did you eat?');
    const kcal = Number.isInteger(b.kcal) && (b.kcal as number) >= 0 && (b.kcal as number) < 10000 ? b.kcal as number : 0;
    const { tz } = await profileMode(env, ctx.userId);
    const today = dayOf(new Date(), tz);
    await execute(env.DB_CORE, `INSERT INTO core_body_meal (id, owner_ref, eaten_at, on_date, title, kcal, note) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [crypto.randomUUID(), ctx.userId, new Date().toISOString(), today, title, kcal, kcal ? null : 'Noted in the app · kcal to come']);
    return ok({ date: today, title });
  });
}
