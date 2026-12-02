import { cached } from '../../../shared/src/cache';
import type { Router } from '../../../shared/src/router';
import { ok, notFound } from '../../../shared/src/response';
import type { QuranEnv } from '../env';
import { lexiconLemma, lexiconRoot } from './practice-sarf';
import { createAlClient } from '../clients/al.client';
import { lemmaReaderDoc, rootReaderDoc, type FamilyUse, type RootEpisode, type RootPresentation } from '../reader-lexicon';

// The lexicon's root and lemma pages in the app's one reader (owner, 2026-11-18): the same data the Forms & words
// pages read (/qr/lexicon/root, /qr/lexicon/lemma), written out as reader documents; a root page also names every
// dictionary that files the root (the AL worker's overview, keyed as each book files it), each a door into its entry.
/// The reader pages' shape: bump it when what they carry changes.
const READER_V = '2026-12-02v';

export function readerLexiconRoutes(router: Router<QuranEnv>) {
  // the page's shape is part of the cache key, so a new shape is never served from an older answer
  const shaped = (req: Request) => { const u = new URL(req.url); u.searchParams.set('v', READER_V); return new Request(u.toString(), req); };
  router.get('/qr/reader/root/:root', (req, env, params) => cached(shaped(req), async () => {
    const root = decodeURIComponent(params.root ?? '').trim();
    type Overview = { sources: Array<{ source_slug: string; title_ar?: string; title_short_ar?: string; author?: string;
      author_death_ah?: number | null; sections?: number; root_norm?: string; found_under?: string; isUnbuilt?: boolean }> };
    type Book = { slug: string; title: string; key: string; author?: string | null; death?: number | null };
    // the page and the dictionaries that file the root are independent: fetched together, not one after the other
    const booksOf = async (): Promise<Book[]> => {
      if (!env.AR_LINGUISTICS) return [];
      const r = await env.AR_LINGUISTICS.fetch(`https://al/al/lex/v2/roots/${encodeURIComponent(root)}`).catch(() => null);
      const d = r?.ok ? ((await r.json()) as { data: Overview }).data : null;
      return (d?.sources ?? []).filter((s) => (s.sections ?? 1) > 0).map((s) => ({
        slug: s.source_slug, title: s.title_short_ar ?? s.title_ar ?? s.source_slug, key: s.found_under ?? s.root_norm ?? root,
        author: s.author ?? null, death: s.author_death_ah ?? null,
      }));
    };
    const [page, books] = await Promise.all([lexiconRoot(env, root, false), booksOf()]);
    if (!page) return notFound(`root ${root}`);
    // the root's own reads: its presentation nodes, essay, slides and pictures (CM) and its Root Stories episodes (Studio)
    const uid = (page as { rootUid?: string }).rootUid;
    const get = async <T,>(svc: Fetcher | undefined, url: string): Promise<T | null> =>
      svc ? svc.fetch(url).then(async (r) => (r.ok ? ((await r.json()) as { data: T }).data : null)).catch(() => null) : null;
    const [pres, eps] = uid ? await Promise.all([
      get<RootPresentation>(env.CONTENT, `https://cm/cm/roots/${encodeURIComponent(uid)}/presentation`),
      get<{ episodes: RootEpisode[] }>(env.STUDIO, `https://st/st/roots/${encodeURIComponent(uid)}/episodes`),
    ]) : [null, null];
    return ok(rootReaderDoc(page, books, pres, eps?.episodes ?? []));
  }, { browser: 60, edge: 3600 }));

  router.get('/qr/reader/lemma/:id', (req, env, params) => cached(shaped(req), async () => {
    const id = decodeURIComponent(params.id ?? '').trim();
    const page = await lexiconLemma(env, id, false) as Record<string, unknown> | null;
    if (!page) return notFound(`lemma ${id}`);
    // how often the Qurʾān uses each seat of the root's verb family, for the Bayyinah-style chart
    const root = String(page.root ?? '').replace(/\s+/g, '');
    // Lane's range of meaning, for each form's chart and for a noun's own page
    const alc = createAlClient(env);
    const [laneForms, lemmaLayers] = await Promise.all([
      alc && root ? alc.laneForms(root).then((r) => r.data.sections ?? []).catch(() => []) : Promise.resolve([]),
      // the layers the registry puts under each form on a word's page (lemma_present_json)
      alc ? alc.lemmaPresent().then((r) => r.data.layers ?? []).catch(() => []) : Promise.resolve([]),
    ]);
    page.laneForms = laneForms;
    page.lemmaLayers = lemmaLayers;
    if (Array.isArray(page.tables) && page.tables.length && root) {
      const { results } = await env.DB_QR.prepare(
        `SELECT form_roman, stem_pos, gt_tense, gt_voice, gt_derivation_type, COUNT(*) AS n,
                GROUP_CONCAT(DISTINCT word_text) AS words, GROUP_CONCAT(surah || ':' || ayah) AS refs
           FROM qr_word_occurrence WHERE stem_root_ar = ? OR (stem_root_ar IS NULL AND root = ?)
          GROUP BY form_roman, stem_pos, gt_tense, gt_voice, gt_derivation_type`).bind(root, root).all<FamilyUse>()
        .catch(() => ({ results: [] as FamilyUse[] }));
      page.familyUse = results ?? [];
      // each form's verb with its meanings, for the meanings under a chart on a noun's page
      const rootPage = await lexiconRoot(env, root, false).catch(() => null) as { lemmas?: unknown[] } | null;
      page.formVerbs = rootPage?.lemmas ?? [];
    }
    return ok(lemmaReaderDoc(page));
  }, { browser: 60, edge: 3600 }));
}
