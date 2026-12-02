import { cached } from '../../../shared/src/cache';
import type { Router } from '../../../shared/src/router';
import { ok, notFound } from '../../../shared/src/response';
import type { QuranEnv } from '../env';
import { lexiconLemma, lexiconRoot } from './practice-sarf';
import { createAlClient } from '../clients/al.client';
import { docNodes, rootPageId, lemmaPageId } from '../present-nodes';
import { lemmaNodes, type GT, type Part } from '../present-build';
import { lemmaReaderDoc, rootReaderDoc, type FamilyUse, type RootEpisode, type RootPresentation } from '../reader-lexicon';

// The lexicon's root and lemma pages in the app's one reader (owner, 2026-11-18): the same data the Forms & words
// pages read (/qr/lexicon/root, /qr/lexicon/lemma), written out as reader documents; a root page also names every
// dictionary that files the root (the AL worker's overview, keyed as each book files it), each a door into its entry.
/// The reader pages' shape: bump it when what they carry changes.
const READER_V = '2026-12-03f';

export function readerLexiconRoutes(router: Router<QuranEnv>) {
  // the page's shape is part of the cache key, so a new shape is never served from an older answer
  const shaped = (req: Request) => { const u = new URL(req.url); u.searchParams.set('v', READER_V); return new Request(u.toString(), req); };
  // a page is read from its presentation nodes (AL ar_ling_present_node) when they are built; else composed here
  const fromNodes = async (env: QuranEnv, pageId: string, req?: Request): Promise<unknown | null> => {
    if (!env.AR_LINGUISTICS) return null;
    // a refresh asked of the reader page reaches the nodes' own cached answer too
    const refresh = req && new URL(req.url).searchParams.get('refresh') === '1' ? '?refresh=1' : '';
    const r = await env.AR_LINGUISTICS.fetch(`https://al/al/reader/present/${encodeURIComponent(pageId)}${refresh}`).catch(() => null);
    return r?.ok ? ((await r.json()) as { data: unknown }).data : null;
  };
  router.get('/qr/reader/root/:root', (req, env, params) => cached(shaped(req), async () => {
    const root = decodeURIComponent(params.root ?? '').trim();
    const built = await fromNodes(env, rootPageId(root), req);
    if (built) return ok(built);
    const doc = await buildRootDoc(env, root);
    return doc ? ok(doc) : notFound(`root ${root}`);
  }, { browser: 30, edge: 120 }));

  router.get('/qr/reader/lemma/:id', (req, env, params) => cached(shaped(req), async () => {
    const id = decodeURIComponent(params.id ?? '').trim();
    const built = await fromNodes(env, lemmaPageId(id), req);
    if (built) return ok(built);
    const doc = await buildLemmaDoc(env, id);
    return doc ? ok(doc) : notFound(`lemma ${id}`);
  }, { browser: 30, edge: 120 }));

  // the build step: a page composed from the root layers, cut into its node tree, for the seeder to store in AL
  // (GET /qr/present/build/root/:root · /qr/present/build/lemma/:id — read only; nothing is written here)
  router.get('/qr/present/build/root/:root', async (_req, env, params) => {
    const root = decodeURIComponent(params.root ?? '').trim();
    const doc = await buildRootDoc(env, root);
    return doc ? ok({ nodes: docNodes(doc, { scope: 'root', root }) }) : notFound(`root ${root}`);
  });
  router.get('/qr/present/build/lemma/:id', async (_req, env, params) => {
    const id = decodeURIComponent(params.id ?? '').trim();
    const page = await enrichLemma(env, id);
    if (!page) return notFound(`lemma ${id}`);
    page.books = page.root ? await rootBooks(env, String(page.root).replace(/\s+/g, '')) : [];
    // its grammar words as GT terms (names, short form, definition, colour, icon) and the parts' titles, from AL
    const al = async <T,>(path: string): Promise<T | null> => env.AR_LINGUISTICS
      ? env.AR_LINGUISTICS.fetch(`https://al${path}`).then(async (r) => (r.ok ? ((await r.json()) as { data: T }).data : null)).catch(() => null) : null;
    const ids = [...new Set([...((page.lemmaProps as Array<{ id: string }> | undefined) ?? []).map((p) => p.id), 'GT:form_tier:sarf_saghir'])].filter((x) => x.startsWith('GT:'));
    const [gt, keys] = await Promise.all([
      ids.length ? al<Record<string, GT>>(`/al/gram/terms/resolve?ids=${encodeURIComponent(ids.join(','))}`) : Promise.resolve({}),
      al<Record<string, Part>>(`/al/present/parts/lemma?v=0242`)   // the parts' version in the key: a change shows at once,
    ]);
    return ok({ nodes: lemmaNodes(page, gt ?? {}, keys ?? {}, id) });
  });
}

/// Every dictionary that has an entry for the root (owner, 2026-12-02: "all links for lexicon available — he can view
/// any"): the books AL counts sections in, and every book that states the root's first meaning (its aṣl) — those
/// entries open even where AL counts no sections (الجمهرة, التهذيب, المحكم, الأساس, القاموس).
export async function rootBooks(env: QuranEnv, root: string): Promise<Array<{ slug: string; title: string; key: string; author?: string | null; death?: number | null }>> {
  type Overview = { sources: Array<{ source_slug: string; title_ar?: string; title_short_ar?: string; author?: string;
    author_death_ah?: number | null; sections?: number; root_norm?: string; found_under?: string }> };
  if (!env.AR_LINGUISTICS) return [];
  const get = async <T,>(path: string): Promise<T | null> => env.AR_LINGUISTICS!.fetch(`https://al${path}`)
    .then(async (r) => (r.ok ? ((await r.json()) as { data: T }).data : null)).catch(() => null);
  const [d, layers] = await Promise.all([
    get<Overview>(`/al/lex/v2/roots/${encodeURIComponent(root)}`),
    get<{ layers?: Array<{ code: string; rows?: Array<{ source?: { slug?: string } }> }> }>(`/al/root/present/${encodeURIComponent(root)}?v=0248m`),
  ]);
  const asl = new Set(((layers?.layers ?? []).find((l) => l.code === '12-ASL')?.rows ?? []).map((r) => r.source?.slug).filter(Boolean) as string[]);
  return (d?.sources ?? []).filter((s) => (s.sections ?? 1) > 0 || asl.has(s.source_slug)).map((s) => ({
    slug: s.source_slug, title: s.title_short_ar ?? s.title_ar ?? s.source_slug, key: s.found_under ?? s.root_norm ?? root,
    author: s.author ?? null, death: s.author_death_ah ?? null,
  }));
}

/// A root's page composed from its layers (and its CM narrative, its Studio episodes).
export async function buildRootDoc(env: QuranEnv, root: string) {
    const booksOf = () => rootBooks(env, root);
    const [page, books] = await Promise.all([lexiconRoot(env, root, false), booksOf()]);
    if (!page) return null;
    // the root's own reads: its presentation nodes, essay, slides and pictures (CM) and its Root Stories episodes (Studio)
    const uid = (page as { rootUid?: string }).rootUid;
    const get = async <T,>(svc: Fetcher | undefined, url: string): Promise<T | null> =>
      svc ? svc.fetch(url).then(async (r) => (r.ok ? ((await r.json()) as { data: T }).data : null)).catch(() => null) : null;
    const [pres, eps] = uid ? await Promise.all([
      get<RootPresentation>(env.CONTENT, `https://cm/cm/roots/${encodeURIComponent(uid)}/presentation`),
      get<{ episodes: RootEpisode[] }>(env.STUDIO, `https://st/st/roots/${encodeURIComponent(uid)}/episodes`),
    ]) : [null, null];
    return rootReaderDoc(page, books, pres, eps?.episodes ?? []);
}

/// A word's page composed from its layers.
export async function buildLemmaDoc(env: QuranEnv, id: string) {
    const page = await enrichLemma(env, id);
    if (!page) return null;
    return { ...lemmaReaderDoc(page), root: String(page.root ?? '').replace(/\s+/g, '') };
}

/// A word with everything its page draws: its AL layers, Lane by form, the Qurʾān's use of each seat, its books' titles.
export async function enrichLemma(env: QuranEnv, id: string): Promise<Record<string, unknown> | null> {
    const page = await lexiconLemma(env, id, false) as Record<string, unknown> | null;
    if (!page) return null;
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
    // the books it quotes, named by their Arabic titles (AL ar_ling_source), never their slugs
    const wz = page.wazn as { source?: { book?: string } } | undefined;
    const slugs = String(wz?.source?.book ?? '').split('+').map((x) => x.trim()).filter(Boolean);
    if (slugs.length && env.AR_LINGUISTICS) {
      const r = await env.AR_LINGUISTICS.fetch(`https://al/al/sources/titles?slugs=${encodeURIComponent(slugs.join(','))}`).catch(() => null);
      page.bookTitles = r?.ok ? ((await r.json()) as { data: Record<string, string> }).data : {};
    }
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
    return page;
}
