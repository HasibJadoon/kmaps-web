import { cached } from '../../../shared/src/cache';
import type { Router } from '../../../shared/src/router';
import { ok, badRequest, notFound } from '../../../shared/src/response';
import { query } from '../../../shared/src/db';
import type { QuranEnv } from '../env';
import { labels, byKey, type Label } from '../lib/labels';

// Quran Roots — the hub of every root of the Qurʾān (owner, 2026-12-27: "hub to filter presentation of all Quranic
// roots · filter by surah · proper design: root → the lemma · my hub for root films, stories, root drills").
//   GET /qr/roots/hub[?surah=N]     every root (or one sūra's): how often, its lemmas, where its meaning starts, its
//                                   arc, and what exists for it — a film, drills, a synthesis — as tags to filter by
//   GET /qr/roots/hub/root/:root    one root's own hub: its presentation, every lemma, its films and Shorts, its drills
// Roots and lemmas are read from qr_word_occurrence; films from Studio's Root Stories series; drill counts from the
// drill bank; meanings from the lexicon worker's synthesis. Words on the screen are qr_study_label rows (scope
// 'roots_hub'). Nothing is written here.

interface RootRow { root: string; n: number; ayat: number | null; here: number | null; lemmas: number | null; uid: string | null; k: number; k0: number }
interface SurahRow { id: number; name_ar: string; name: string | null; meaning: string | null; roots: number }
type Synth = { root: string; en: string | null; ar: string | null; arc?: string[] };
type Film = { uid: string; id: string; no: number | null; title: string | null; shorts: number };
type Episode = { id: string; no: number | null; title: string | null; url: string; shorts?: Episode[] };

async function peer<T>(f: Fetcher | undefined, url: string): Promise<T | null> {
  if (!f) return null;
  const r = await f.fetch(url).catch(() => null);
  return r?.ok ? ((await r.json()) as { data: T }).data : null;
}
/// The synthesized roots as the lexicon worker lists them (their aṣl in English, their arc), by root.
const synthesized = async (env: QuranEnv) =>
  new Map(((await peer<{ roots?: Synth[] }>(env.AR_LINGUISTICS, 'https://al/al/root/synthesis'))?.roots ?? []).map((x) => [x.root, x]));
/// The Root Stories films, by the root's AL id.
const films = async (env: QuranEnv) =>
  new Map(((await peer<{ episodes?: Film[] }>(env.STUDIO, 'https://st/st/roots/episodes'))?.episodes ?? []).map((x) => [x.uid, x]));
/// How many drills each root has in the bank.
const drillCounts = async (env: QuranEnv) =>
  new Map(((await peer<{ roots?: Array<{ root: string; n: number }> }>(env.CORE, 'https://core/core/cyb/drills/roots'))?.roots ?? []).map((x) => [x.root, x.n]));

type DoorItem = { title: string; titleAr?: string | null; sub?: string | null; badge?: string | null; url?: string | null; image?: string | null };
/// A Library door whose shelves run sūra by sūra: the family's story films, the root films, the drill sets.
async function shelfDoor(env: QuranEnv, key: 'family' | 'films' | 'drills') {
  const L = byKey((await labels(env)).roots_hub); const l = L.get(`lib_${key}`);
  const surahs = await query<{ id: number; name_ar: string; name: string | null }>(env.DB_QR,
    `SELECT id, name_ar, COALESCE(name_translit, name_en) AS name FROM qr_surah ORDER BY id`);
  const nameOf = new Map(surahs.map((x) => [x.id, x]));
  const head = { title: l?.label ?? key, titleAr: l?.labelAr ?? null, detail: l?.detail ?? null };
  const section = (n: number, items: DoorItem[]) => ({ key: `surah:${n}`, title: `${n} · ${nameOf.get(n)?.name ?? ''}`, titleAr: nameOf.get(n)?.name_ar ?? null,
    icon: l?.icon ?? 'circle', count: items.length, note: null, items });
  if (key === 'family') {
    type Piece = { piece: { en: string } | null; title: string | null; titleAr: string | null; cover?: string | null; films: Record<string, { video: string | null }> };
    const sum = await peer<{ surahs?: Array<{ no: number }> }>(env.ARABIC, 'https://ar/ar/quran/path/summary');
    const each = await Promise.all((sum?.surahs ?? []).slice(0, 12).map(async (x) => ({ no: x.no,
      days: (await peer<{ days?: Array<{ passage: string | null; pieces: Piece[] }> }>(env.ARABIC, `https://ar/ar/quran/path?surah=${x.no}`))?.days ?? [] })));
    return { ...head, sections: each.map((x) => section(x.no, x.days.flatMap((d) => d.pieces.map((p) => ({
      title: p.title ?? '', titleAr: p.titleAr, sub: [p.piece?.en, d.passage].filter(Boolean).join(' · '),
      badge: Object.keys(p.films ?? {}).map((c) => c.toUpperCase()).join(' ') || null,
      url: p.films?.ar?.video ?? p.films?.en?.video ?? null, image: p.cover ?? null }))))).filter((x) => x.items.length) };
  }
  const [firsts, synth, film, drills] = await Promise.all([
    query<{ root: string; k0: number; uid: string | null }>(env.DB_QR,
      `SELECT o.root, MIN(o.surah * 1000000 + o.ayah * 1000 + o.word_index) AS k0, MAX(g.root_uid) AS uid
         FROM qr_word_occurrence o LEFT JOIN qr_root_registry g ON g.root_ar = o.root
        WHERE o.root IS NOT NULL AND o.root <> '' GROUP BY o.root ORDER BY k0`),
    synthesized(env), films(env), drillCounts(env)]);
  const by = new Map<number, DoorItem[]>();
  for (const r of firsts) {
    const f = r.uid ? film.get(r.uid) : undefined; const d = drills.get(r.root) ?? 0;
    if (key === 'films' ? !f : !d) continue;
    const n = Math.floor(r.k0 / 1000000);
    by.set(n, [...(by.get(n) ?? []), key === 'films'
      ? { title: synth.get(r.root)?.en ?? f?.title ?? '', titleAr: r.root, sub: null, badge: f?.no != null ? `#${f.no}` : null, url: `com.kmaps.app://episode/${encodeURIComponent(f!.id)}` }
      : { title: synth.get(r.root)?.en ?? '', titleAr: r.root, sub: null, badge: `${d}`, url: `com.kmaps.app://lexicon/quran-root/${encodeURIComponent(r.root)}` }]);
  }
  return { ...head, sections: [...by].slice(0, 30).map(([n, items]) => section(n, items)) };
}

const words = (L: Map<string, Label>) => (k: string, fallback: string) => L.get(k)?.label ?? fallback;

export function rootsHubRoutes(router: Router<QuranEnv>) {
  // one root's hub — the literal 'root' segment, so registered before nothing else under /qr/roots/hub
  router.get('/qr/roots/hub/root/:root', (req, env, params) => cached(req, async () => {
    const root = decodeURIComponent(params.root ?? '').replace(/\s+/g, '');
    if (!root) return badRequest('root required');
    const [lemmas, tot, reg, synth, all, drills] = await Promise.all([
      query<{ lemma: string; id: string | null; pos: string | null; n: number; k: number; en: string | null }>(env.DB_QR,
        `SELECT lemma, MAX(gid_lemma) AS id, MAX(stem_pos) AS pos, COUNT(*) AS n, MAX(here_en) AS en,
                MIN(surah * 1000000 + ayah * 1000 + word_index) AS k
           FROM qr_word_occurrence WHERE root = ? AND lemma IS NOT NULL AND lemma <> '' GROUP BY lemma ORDER BY n DESC, lemma`, [root]),
      query<{ n: number; ayat: number; surahs: number }>(env.DB_QR,
        `SELECT COUNT(*) AS n, COUNT(DISTINCT surah * 1000 + ayah) AS ayat, COUNT(DISTINCT surah) AS surahs
           FROM qr_word_occurrence WHERE root = ?`, [root]),
      query<{ root_uid: string | null }>(env.DB_QR, `SELECT root_uid FROM qr_root_registry WHERE root_ar = ? LIMIT 1`, [root]),
      synthesized(env), labels(env), drillCounts(env),
    ]);
    if (!tot[0]?.n) return notFound(`root ${root}`);
    const uid = reg[0]?.root_uid ?? null;
    const made = uid ? await peer<{ essay: { slug: string; title: string } | null; deck: { slug: string; title: string; slides: number } | null }>(
      env.CONTENT, `https://cm/cm/roots/${encodeURIComponent(uid)}/presentation`) : null;
    const eps = uid ? (await peer<{ episodes?: Episode[] }>(env.STUDIO, `https://st/st/roots/${encodeURIComponent(uid)}/episodes`))?.episodes ?? [] : [];
    const L = byKey(all.roots_hub); const word = words(L);
    const s = synth.get(root);
    const ref = (k: number) => `${Math.floor(k / 1000000)}:${Math.floor((k % 1000000) / 1000)}`;
    const nDrills = drills.get(root) ?? 0;
    type Item = { title: string; titleAr?: string | null; sub?: string | null; badge?: string | null; url?: string | null };
    const sections: Array<{ key: string; title: string; titleAr: string | null; icon: string; count: number | null; note?: string | null; items: Item[] }> = [];
    const sec = (key: string, fallback: string, icon: string, items: Item[], count: number | null = items.length, note: string | null = null) => {
      const l = L.get(`sec_${key}`);
      sections.push({ key, title: l?.label ?? fallback, titleAr: l?.labelAr ?? null, icon: l?.icon ?? icon, count, note, items });
    };
    sec('present', 'Presentation', 'doc.richtext', [{
      title: word('open_present', 'The root, told in full'), titleAr: root,
      sub: s?.en ?? null, url: `com.kmaps.app://lexicon/root-page/${encodeURIComponent(root)}` }], null);
    sec('lexicons', 'Lexicons', 'books.vertical', [{
      title: word('open_lexicons', 'The root in the classical dictionaries'), titleAr: null,
      url: `com.kmaps.app://lexicon/root/${encodeURIComponent(root)}` }], null);
    sec('stories', 'Stories & Essays', 'book.pages', [
      ...(made?.deck ? [{ title: made.deck.title, sub: word('story', 'Story'), badge: `${made.deck.slides}`, url: `com.kmaps.app://deck/${encodeURIComponent(made.deck.slug)}` }] : []),
      ...(made?.essay ? [{ title: made.essay.title, sub: word('essay', 'Essay'), badge: null, url: `com.kmaps.app://essay/${encodeURIComponent(made.essay.slug)}` }] : []),
    ], undefined, made?.deck || made?.essay ? null : word('no_story', 'No story or essay written yet'));
    sec('lemmas', 'Lemmas', 'textformat', lemmas.map((m) => ({
      title: m.en ?? '', titleAr: m.lemma, sub: `${word('first', 'first')} ${ref(m.k)}`, badge: `${m.n}`,
      url: m.id ? `com.kmaps.app://lexicon/lemma/${encodeURIComponent(m.id)}` : null })));
    sec('films', 'Films & Shorts', 'film', eps.flatMap((e) => [
      { title: e.title ?? '', sub: word('film', 'Film'), badge: e.no != null ? `#${e.no}` : null, url: e.url },
      ...(e.shorts ?? []).map((k) => ({ title: k.title ?? '', sub: word('short', 'Short'), badge: null, url: k.url })),
    ]), eps.length ? eps.length + eps.reduce((a, e) => a + (e.shorts?.length ?? 0), 0) : 0, eps.length ? null : word('no_film', 'No film planned yet'));
    sec('drills', 'Drills', 'checklist', [], nDrills, nDrills ? word('drills_note', 'In the drill bank — practised from the sūra that introduces them') : word('no_drills', 'No drills authored yet'));
    return ok({
      labels: { title: word('title', 'Quran Roots'), times: word('times', 'times'), ayat: word('ayat', 'āyāt'),
                surahs: word('surahs', 'sūras'), lemmas: word('lemmas', 'lemmas') },
      root, en: s?.en ?? null, ar: s?.ar ?? null, arc: s?.arc ?? [],
      n: tot[0].n, ayat: tot[0].ayat, surahs: tot[0].surahs, lemmas: lemmas.length, sections,
    });
  }, { browser: 60, edge: 600 }));

  // the hub's home: where the path starts, the path itself (sūra 1 → 114, each stop the roots that sūra brings for the
  // first time), and the library's shelves with how much each holds — GET /qr/roots/hub/home
  router.get('/qr/roots/hub/home', (req, env) => cached(req, async () => {
    const [firsts, surahs, synth, all, film, drills] = await Promise.all([
      query<{ root: string; k0: number; uid: string | null }>(env.DB_QR,
        `SELECT o.root, MIN(o.surah * 1000000 + o.ayah * 1000 + o.word_index) AS k0, MAX(g.root_uid) AS uid
           FROM qr_word_occurrence o LEFT JOIN qr_root_registry g ON g.root_ar = o.root
          WHERE o.root IS NOT NULL AND o.root <> '' GROUP BY o.root ORDER BY k0`),
      query<{ id: number; name_ar: string; name: string | null; meaning: string | null }>(env.DB_QR,
        `SELECT id, name_ar, COALESCE(name_translit, name_en) AS name, name_meaning_en AS meaning FROM qr_surah ORDER BY id`),
      synthesized(env), labels(env), films(env), drillCounts(env),
    ]);
    const [[themes], [stories]] = await Promise.all([
      query<{ n: number }>(env.DB_QR, `SELECT COUNT(*) AS n FROM qr_topic_registry`),
      query<{ n: number }>(env.DB_QR, `SELECT COUNT(DISTINCT term_key) AS n FROM qr_keyterm_story WHERE status = 'live'`),
    ]);
    const L = byKey(all.roots_hub); const word = words(L);
    const door = (key: string, fallback: string, count: number) => {
      const l = L.get(`door_${key}`);
      return { key, label: l?.label ?? fallback, labelAr: l?.labelAr ?? null, icon: l?.icon ?? 'circle', count };
    };
    const fresh = new Map<number, number>();
    for (const r of firsts) { const s = Math.floor(r.k0 / 1000000); fresh.set(s, (fresh.get(s) ?? 0) + 1); }
    const shelf = (key: string, fallback: string, count: number) => {
      const l = L.get(`filter_${key}`);
      return { key, label: l?.label ?? fallback, labelAr: l?.labelAr ?? null, icon: l?.icon ?? 'circle', count };
    };
    return ok({
      labels: { title: word('title', 'Quran Roots'), titleAr: L.get('title')?.labelAr ?? 'جذور القرآن', detail: L.get('title')?.detail ?? null,
                start: word('start', 'Start'), resume: word('resume', 'Continue'), library: word('library', 'Library'),
                path: word('path', 'The path'), pathDetail: L.get('path')?.detail ?? null, newRoots: word('new_roots', 'new roots') },
      total: firsts.length,
      start: firsts[0]?.root ?? null,
      cast: [...L.entries()].filter(([k]) => k.startsWith('cast_')).map(([k, l]) => ({ key: k.slice(5), label: l.label, labelAr: l.labelAr ?? null, icon: l.icon ?? 'person', count: 0,
        image: (l.extra?.picture as string | undefined) ?? null, host: l.extra?.host === true, line: l.detail ?? null })),
      doors: [door('roots', 'Roots', firsts.length), door('themes', 'Themes', themes?.n ?? 0), door('stories', 'Stories', stories?.n ?? 0)],
      shelves: [
        shelf('all', 'All', firsts.length),
        shelf('film', 'Films', firsts.filter((r) => r.uid && film.has(r.uid)).length),
        shelf('drills', 'Drills', firsts.filter((r) => drills.has(r.root)).length),
        shelf('built', 'Synthesized', firsts.filter((r) => synth.has(r.root)).length),
      ],
      path: surahs.map((s) => ({ id: s.id, nameAr: s.name_ar, name: s.name, meaning: s.meaning, fresh: fresh.get(s.id) ?? 0 })),
    });
  }, { browser: 60, edge: 1800 }));

  // the Library — GET /qr/roots/hub/library. Its round tabs in two groups: by kind (what a thing is: a story film,
  // a word story, a root film, a drill set) and by subject, each subject kept by one of the cast. A tab is a label
  // row (lib_<key>) whose extra says its group, the hub page it opens (path) and, for a subject, its keeper.
  router.get('/qr/roots/hub/library', (req, env) => cached(req, async () => {
    const L = byKey((await labels(env)).roots_hub);
    const face = (who: unknown) => (typeof who === 'string' ? ((L.get(`cast_${who}`)?.extra?.picture as string | undefined) ?? null) : null);
    return ok({
      title: L.get('library')?.label ?? 'Library', titleAr: L.get('library')?.labelAr ?? null,
      tabs: [...L.entries()].filter(([k]) => k.startsWith('lib_')).map(([k, l]) => ({
        key: k.slice(4), label: l.label, labelAr: l.labelAr ?? null, icon: l.icon ?? 'circle', color: l.color ?? null,
        group: (l.extra?.group as string | undefined) ?? 'kind', path: (l.extra?.path as string | undefined) ?? null,
        image: face(l.extra?.keeper) })),
    });
  }, { browser: 60, edge: 1800 }));

  // one door of the hub — GET /qr/roots/hub/door/themes | stories | family | films | drills. Themes are the topic registry, grouped by its
  // domain; stories are the key-term stories, one row per term. A row opens its story deck when one is made.
  router.get('/qr/roots/hub/door/:key', (req, env, params) => cached(req, async () => {
    const key = params.key;
    if (!['themes', 'stories', 'family', 'films', 'drills'].includes(key)) return notFound('No such door');
    if (key === 'family' || key === 'films' || key === 'drills') return ok(await shelfDoor(env, key));
    const [all, terms] = await Promise.all([
      labels(env),
      query<{ term_key: string; topic_ref: string | null; term_ar: string | null; term_root: string | null; deck: string | null; n: number; label_en: string | null }>(env.DB_QR,
        `SELECT s.term_key, MAX(s.topic_ref) AS topic_ref, MAX(s.term_ar) AS term_ar, MAX(s.term_root) AS term_root,
                MAX(s.deck_slug) AS deck, COUNT(*) AS n, MAX(k.label_en) AS label_en
           FROM qr_keyterm_story s LEFT JOIN qr_keyterm k ON k.term_key = s.term_key
          WHERE s.status = 'live' AND s.term_key IS NOT NULL GROUP BY s.term_key ORDER BY MIN(s.rowid)`),
    ]);
    const L = byKey(all.roots_hub); const l = L.get(`door_${key}`);
    const deck = (slug: string | null) => (slug ? `com.kmaps.app://deck/${encodeURIComponent(slug)}` : null);
    const head = { title: l?.label ?? key, titleAr: l?.labelAr ?? null, detail: l?.detail ?? null };
    if (key === 'stories') {
      return ok({ ...head, sections: [{ key: 'stories', title: head.title, titleAr: head.titleAr, icon: l?.icon ?? 'circle', count: terms.length,
        note: terms.length ? null : (L.get('no_story')?.label ?? null),
        items: terms.map((t) => ({ title: t.label_en ?? L.get(`term_${t.term_key}`)?.label ?? t.term_key, titleAr: t.term_ar, sub: t.term_root, badge: `${t.n}`, url: deck(t.deck) })) }] });
    }
    const topics = await query<{ id: string; en: string; ar: string | null; domain: string | null }>(env.DB_QR,
      `SELECT id, topic_label_en AS en, topic_label_ar AS ar, topic_domain AS domain FROM qr_topic_registry ORDER BY topic_domain, rowid`);
    const made = new Map(terms.filter((t) => t.topic_ref).map((t) => [t.topic_ref as string, t]));
    const groups = new Map<string, typeof topics>();
    for (const t of topics) { const d = t.domain ?? ''; groups.set(d, [...(groups.get(d) ?? []), t]); }
    return ok({ ...head, sections: [...groups].map(([d, list]) => ({
      key: `domain:${d}`, title: L.get(`domain_${d}`)?.label ?? d, titleAr: L.get(`domain_${d}`)?.labelAr ?? null,
      icon: L.get(`domain_${d}`)?.icon ?? l?.icon ?? 'circle', count: list.length, note: null,
      items: list.map((t) => { const m = made.get(t.id); return { title: t.en, titleAr: t.ar, sub: m ? null : (L.get('no_story')?.label ?? null), badge: m ? `${m.n}` : null, url: deck(m?.deck ?? null) }; }),
    })) });
  }, { browser: 60, edge: 1800 }));

  // one sūra's room — GET /qr/roots/hub/surah/:n. Everything the hub holds for that sūra in one place: its stories
  // (the PATH pieces filmed for its passages), the roots it brings for the first time, their films, their drills,
  // and the activity places that fill as they are made. Sūra 1 is the sample every other sūra follows.
  router.get('/qr/roots/hub/surah/:n', (req, env, params) => cached(req, async () => {
    const n = Number(params.n);
    if (!Number.isInteger(n) || n < 1 || n > 114) return notFound('No such sūra');
    type Piece = { slug: string; piece: { en: string; ar: string } | null; title: string | null; titleAr: string | null; cover?: string | null; films: Record<string, { video: string | null }> };
    const [roots, surah, core, terms, synth, all, film, drills, path] = await Promise.all([
      query<{ root: string; n: number; uid: string | null; k0: number }>(env.DB_QR,
        `SELECT o.root, COUNT(*) AS n, MAX(g.root_uid) AS uid, MIN(o.surah * 1000000 + o.ayah * 1000 + o.word_index) AS k0
           FROM qr_word_occurrence o LEFT JOIN qr_root_registry g ON g.root_ar = o.root
          WHERE o.root IS NOT NULL AND o.root <> '' GROUP BY o.root HAVING k0 >= ? AND k0 < ? ORDER BY k0`, [n * 1000000, (n + 1) * 1000000]),
      query<{ name_ar: string; name: string | null; meaning: string | null }>(env.DB_QR,
        `SELECT name_ar, COALESCE(name_translit, name_en) AS name, name_meaning_en AS meaning FROM qr_surah WHERE id = ?`, [n]),
      query<{ root: string; ar: string | null }>(env.DB_QR, `SELECT root, text_ar AS ar FROM qr_vocab_root_core`),
      query<{ term_key: string; term_ar: string | null; deck: string | null; n: number; label_en: string | null }>(env.DB_QR,
        `SELECT s.term_key, MAX(s.term_ar) AS term_ar, MAX(s.deck_slug) AS deck, COUNT(*) AS n, MAX(k.label_en) AS label_en
           FROM qr_keyterm_story s LEFT JOIN qr_keyterm k ON k.term_key = s.term_key
          WHERE s.status = 'live' AND s.term_key IS NOT NULL AND REPLACE(REPLACE(REPLACE(s.term_root, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا') IN (
                SELECT REPLACE(REPLACE(REPLACE(root, 'أ', 'ا'), 'إ', 'ا'), 'آ', 'ا') FROM qr_word_occurrence WHERE surah = ? AND root <> '' GROUP BY root)
          GROUP BY s.term_key ORDER BY MIN(s.rowid)`, [n]),
      synthesized(env), labels(env), films(env), drillCounts(env),
      peer<{ days?: Array<{ day: number; label: string; passage: string | null; coreEn: string | null; pieces: Piece[] }> }>(env.ARABIC, `https://ar/ar/quran/path?surah=${n}`),
    ]);
    const L = byKey(all.roots_hub); const word = words(L);
    const asl = new Map(core.map((c) => [c.root, c.ar]));
    type Item = { title: string; titleAr?: string | null; sub?: string | null; badge?: string | null; url?: string | null; image?: string | null };
    const sections: Array<{ key: string; title: string; titleAr: string | null; icon: string; count: number | null; note: string | null; items: Item[] }> = [];
    const sec = (key: string, fallback: string, icon: string, items: Item[], empty: string, count: number | null = items.length) => {
      const l = L.get(`sec_${key}`);
      sections.push({ key, title: l?.label ?? fallback, titleAr: l?.labelAr ?? null, icon: l?.icon ?? icon, count,
                      note: items.length || (count ?? 0) > 0 ? (l?.detail ?? null) : (L.get(empty)?.label ?? null), items });
    };
    const days = path?.days ?? [];
    sec('surah_stories', 'Stories', 'book.pages', days.flatMap((d) => d.pieces.map((p) => ({
      title: p.title ?? '', titleAr: p.titleAr, sub: [p.piece?.en, d.passage].filter(Boolean).join(' · '),
      badge: Object.keys(p.films ?? {}).map((x) => x.toUpperCase()).join(' ') || null,
      url: p.films?.ar?.video ?? p.films?.en?.video ?? null, image: p.cover ?? null }))), 'no_story');
    sec('surah_terms', 'Key words', 'key', terms.map((t) => ({ title: t.label_en ?? L.get(`term_${t.term_key}`)?.label ?? t.term_key, titleAr: t.term_ar, sub: null, badge: `${t.n}`,
      url: t.deck ? `com.kmaps.app://deck/${encodeURIComponent(t.deck)}` : null })), 'no_story');
    sec('surah_roots', 'New roots', 'tree', roots.map((r) => {
      const marks = [r.uid && film.has(r.uid) ? '▶' : null, drills.get(r.root) ? `${drills.get(r.root)}` : null].filter(Boolean).join(' · ');
      return { title: synth.get(r.root)?.en ?? '', titleAr: r.root, sub: synth.get(r.root)?.en ? null : asl.get(r.root) ?? null, badge: marks || null,
               url: `com.kmaps.app://lexicon/quran-root/${encodeURIComponent(r.root)}` };
    }), 'no_story');
    const eps = roots.flatMap((r) => { const f = r.uid ? film.get(r.uid) : null; return f ? [{ r, f }] : []; });
    sec('surah_films', 'Root films', 'film', eps.map(({ r, f }) => ({ title: f.title ?? '', titleAr: r.root, sub: f.shorts ? `${f.shorts} ${word('short', 'Short')}` : null,
      badge: f.no != null ? `#${f.no}` : null, url: `com.kmaps.app://episode/${encodeURIComponent(f.id)}` })), 'no_film');
    const nDrills = roots.reduce((a, r) => a + (drills.get(r.root) ?? 0), 0);
    sec('surah_drills', 'Drills', 'checklist', roots.filter((r) => drills.get(r.root)).map((r) => ({ title: synth.get(r.root)?.en ?? '', titleAr: r.root, sub: null, badge: `${drills.get(r.root)}`, url: null })), 'no_drills', nDrills);
    sec('surah_play', 'Activities', 'gamecontroller', [...L.entries()].filter(([k]) => k.startsWith('play_')).map(([, l]) => ({ title: l.label, titleAr: l.labelAr ?? null, sub: l.detail ?? null, badge: null, url: null })), 'no_story');
    return ok({ title: `${n} · ${surah[0]?.name ?? ''}`, titleAr: surah[0]?.name_ar ?? null, detail: days[0]?.coreEn ?? surah[0]?.meaning ?? null,
      // a shelf with nothing on it is left out: the room shows what the sūra has
      sections: sections.filter((x) => x.items.length > 0) });
  }, { browser: 60, edge: 900 }));

  router.get('/qr/roots/hub', (req, env) => {
    // by=quran (default): in muṣḥaf order from sūra 1, each root under the sūra that first brings it; by=letter: a–z
    const byLetter = new URL(req.url).searchParams.get('by') === 'letter';
    const raw = new URL(req.url).searchParams.get('surah');
    const surah = raw ? Number(raw) : null;
    if (surah !== null && !(Number.isInteger(surah) && surah >= 1 && surah <= 114)) return Promise.resolve(badRequest('surah must be 1–114'));
    return cached(req, async () => {
      // each root: how often (in the sūra asked for, else the whole Qurʾān), its lemmas across the whole Qurʾān, its AL id
      const scope = surah ? 'WHERE o.surah = ? AND o.root IS NOT NULL AND o.root <> \'\'' : 'WHERE o.root IS NOT NULL AND o.root <> \'\'';
      const [roots, surahs, asl, synth, all, film, drills] = await Promise.all([
        query<RootRow>(env.DB_QR,
          // k = where the root first comes in the scope asked for; k0 = where it first comes in the whole Qurʾān
          `WITH L AS (SELECT root, COUNT(DISTINCT lemma) AS lm, MIN(surah * 1000000 + ayah * 1000 + word_index) AS k0
                        FROM qr_word_occurrence WHERE root IS NOT NULL AND root <> '' GROUP BY root)
           SELECT o.root, COUNT(*) AS n, COUNT(DISTINCT o.surah * 1000 + o.ayah) AS ayat, COUNT(DISTINCT o.lemma) AS here,
                  L.lm AS lemmas, g.root_uid AS uid, MIN(o.surah * 1000000 + o.ayah * 1000 + o.word_index) AS k, L.k0 AS k0
             FROM qr_word_occurrence o LEFT JOIN L ON L.root = o.root LEFT JOIN qr_root_registry g ON g.root_ar = o.root
             ${scope} GROUP BY o.root ORDER BY ${byLetter ? 'o.root' : 'k'}`, surah ? [surah] : []),
        query<SurahRow>(env.DB_QR,
          `SELECT s.id, s.name_ar, COALESCE(s.name_translit, s.name_en) AS name, s.name_meaning_en AS meaning,
                  (SELECT COUNT(DISTINCT w.root) FROM qr_word_occurrence w WHERE w.surah = s.id AND w.root IS NOT NULL) AS roots
             FROM qr_surah s ORDER BY s.id`),
        query<{ root: string; ar: string | null }>(env.DB_QR, `SELECT root, MAX(text_ar) AS ar FROM qr_vocab_root_core GROUP BY root`),
        synthesized(env), labels(env), films(env), drillCounts(env),
      ]);
      const aslOf = new Map(asl.map((a) => [a.root, a.ar]));
      const L = byKey(all.roots_hub); const word = words(L);
      const here = surah ? surahs.find((s) => s.id === surah) ?? null : null;
      const nameOf = new Map(surahs.map((s) => [s.id, s]));
      const at = (k: number) => `${Math.floor(k / 1000000)}:${Math.floor((k % 1000000) / 1000)}`;
      const out = roots.map((r) => {
        const s = synth.get(r.root); const f = r.uid ? film.get(r.uid) : undefined; const d = drills.get(r.root) ?? 0;
        // 'new' = this sūra is where the Qurʾān first brings the root (a sūra's own new vocabulary)
        const fresh = surah ? Math.floor(r.k0 / 1000000) === surah : false;
        const tags = [fresh ? 'new' : '', f ? 'film' : '', d ? 'drills' : '', s ? 'built' : ''].filter(Boolean);
        // the heading a root sits under: its first letter, or the sūra that first brings it (in a sūra: new / met before)
        const intro = nameOf.get(Math.floor(r.k0 / 1000000));
        const group = byLetter ? { group: [...r.root][0] ?? '', groupAr: null as string | null }
          : surah ? { group: fresh ? word('group_new', 'New in this sūra') : word('group_seen', 'Met in an earlier sūra'), groupAr: null }
          : { group: `${intro?.id ?? ''} · ${intro?.name ?? ''}`, groupAr: intro?.name_ar ?? null };
        return { root: r.root, ...group, first: at(r.k), n: r.n, ayat: r.ayat, lemmas: r.lemmas ?? 0, lemmasHere: surah ? r.here : null,
                 en: s?.en ?? null, ar: s?.ar ?? aslOf.get(r.root) ?? null, arc: s?.arc ?? [],
                 film: f ? { no: f.no, shorts: f.shorts } : null, drills: d, tags };
      });
      // what to keep: every root, or only those with a film, drills, a synthesis — each with how many there are here
      // in a sūra the new roots come first, each part in reading order
      if (surah && !byLetter) out.sort((a, b) => Number(b.tags.includes('new')) - Number(a.tags.includes('new')));
      const filters = [['all', 'All'], ...(surah ? [['new', 'New here']] : []), ['film', 'Films'], ['drills', 'Drills'], ['built', 'Synthesized']].map(([key, fallback]) => ({
        key, label: word(`filter_${key}`, fallback), icon: L.get(`filter_${key}`)?.icon ?? null,
        count: key === 'all' ? out.length : out.filter((r) => r.tags.includes(key)).length }));
      return ok({
        labels: {
          title: word('title', 'Quran Roots'), titleAr: L.get('title')?.labelAr ?? 'جذور القرآن',
          detail: L.get('title')?.detail ?? null, search: word('search', 'Find a root'),
          allSurahs: word('all_surahs', 'All sūras'), surah: word('surah', 'Sūra'), times: word('times', 'times'),
          ayat: word('ayat', 'āyāt'), roots: word('roots', 'roots'), lemmas: word('lemmas', 'lemmas'),
        },
        surah: here ? { id: here.id, nameAr: here.name_ar, name: here.name, meaning: here.meaning } : null,
        total: out.length, filters, by: byLetter ? 'letter' : 'quran',
        orders: [{ key: 'quran', label: word('order_quran', 'Sūra 1 → 114') }, { key: 'letter', label: word('order_letter', 'A → Z') }],
        surahs: surahs.map((s) => ({ id: s.id, nameAr: s.name_ar, name: s.name, meaning: s.meaning, roots: s.roots })),
        roots: out,
      });
    }, { browser: 60, edge: 1800 });
  });
}
