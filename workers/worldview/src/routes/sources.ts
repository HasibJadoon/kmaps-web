import type { Router } from '../../../shared/src/router';
import { ok, notFound, created, badRequest, paginated } from '../../../shared/src/response';
import { parsePagination } from '../../../shared/src/validate';
import { query } from '../../../shared/src/db';
import type { WorldviewEnv } from '../env';
import { memo } from '../cache';
import { dual } from './prefix';
import { SourceRepo } from '../repositories/source.repo';
import { softFail } from '../../../shared/src/soft-fail';
import { libraryLenses, type LibraryWork, type Named, type Person } from '../lib/library-lenses';
import { withSourceTypeLabel, withUnitTypeLabel, withNoteKindLabel, withEraShortLabel } from '../lib/value-labels';

export function sourceRoutes(router: Router<WorldviewEnv>) {

  router.get('/worldview/sources', async (req, env) => {
    const url = new URL(req.url);
    const page = await new SourceRepo(env.DB_WV).list({
      domain:      url.searchParams.get('domain'),
      source_type: url.searchParams.get('source_type'),
      ...parsePagination(url),
    });
    return paginated({ ...page, rows: page.rows.map(withSourceTypeLabel) });
  });

  router.get('/wv/sources', async (req, env) => {
    const url = new URL(req.url);
    const page = await new SourceRepo(env.DB_WV).list({
      domain:      url.searchParams.get('domain'),
      // The alias dropped this filter while /worldview/sources honoured it,
      // so ?source_type=arc returned the whole shelf.
      source_type: url.searchParams.get('source_type'),
      ...parsePagination(url),
    });
    return paginated({ ...page, rows: page.rows.map(withSourceTypeLabel) });
  });

  // The Library as shelves, loaded a slice at a time. Opening the Library reads only its shelves (GET /library: five
  // lenses — domain, century, thinker, type, tradition — each shelf with its count and a preview); opening a shelf reads its
  // works (GET /library/shelf?lens=&key=); search asks the server (GET /library/search?q=). The whole shelving is
  // built once per version of the store and kept (memo); each answer is kept again by URL (cache.ts) and on the phone.
  // (GET /sources is paged at 100, and the Library once read only its first page — 100 of 600+.)
  const built = (env: WorldviewEnv) => memo(env, 'store', 'library:built:v5', async () => {
    const [rows, fields, traditions, people] = await Promise.all([
      new SourceRepo(env.DB_WV).libraryIndex(),
      query<Named>(env.DB_WV, `SELECT slug AS id, title, title_ar FROM wv_domains`).catch(softFail([] as Named[])),
      query<Named>(env.DB_WV, `SELECT id, title, title_ar FROM wv_traditions`).catch(softFail([] as Named[])),
      query<Person>(env.DB_WV, `
        SELECT id, name_en AS name, name_ar, person_type,
               CASE WHEN birth_year IS NULL AND death_year IS NULL THEN NULL
                    ELSE ifnull(birth_year, '?') || '–' || ifnull(death_year, '') END AS years
          FROM core_person WHERE id IN (SELECT DISTINCT person_ref FROM wv_sources WHERE person_ref IS NOT NULL)
        UNION ALL
        SELECT id, name, name_ar, person_type,
               CASE WHEN birth_year IS NULL AND death_year IS NULL THEN NULL
                    ELSE ifnull(birth_year, '?') || '–' || ifnull(death_year, '') END
          FROM wv_people WHERE person_ref IS NULL AND id IN (SELECT person_ref FROM wv_sources)`)
        .catch(softFail([] as Person[])),
    ]);
    // what search reads for each work: its own words, plus the names of the person behind it (Plato → The Republic)
    const who = new Map(people.map((p) => [p.id, [p.name, p.name_ar]]));
    const haystack = rows.map((r) => { const a = r as typeof r & { author?: string | null; author_ar?: string | null };
      return fold([a.title, a.title_ar, a.author, a.author_ar, a.publisher, a.published_year,
                   ...(who.get(a.person_ref ?? '') ?? [])].filter(Boolean).join(' · ')); });
    const all = { sources: rows.map(withSourceTypeLabel), haystack,
                  lenses: libraryLenses(rows as unknown as LibraryWork[], fields, traditions, people) };
    // Podcasts & videos: the same Library, only what is watched or heard — shelved first by who made it
    const keep = rows.map((r, i) => (['video', 'podcast', 'film'].includes(String(r.source_type)) ? i : -1)).filter((i) => i >= 0);
    const mRows = keep.map((i) => rows[i]);
    const mLenses = libraryLenses(mRows as unknown as LibraryWork[], fields, traditions, people);
    const media = { sources: keep.map((i) => all.sources[i]), haystack: keep.map((i) => haystack[i]),
                    lenses: [...mLenses.filter((l) => l.key === 'author').map((l) => ({ ...l, title: 'By maker' })),
                             ...mLenses.filter((l) => l.key !== 'author')] };
    return { ...all, media };
  });
  // ?set=media: Podcasts & videos; otherwise the whole Library
  const pick = async (env: WorldviewEnv, req: Request) => {
    const b = await built(env);
    return new URL(req.url).searchParams.get('set') === 'media' ? b.media : b;
  };
  // Latin without accents or ʿ/ʾ; Arabic without vowel marks, its hamza seats and final forms made one
  const fold = (t: unknown) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f\u02bf\u02be'’\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();

  dual(router, 'get', '/library', async (req, env) => {
    const b = await pick(env, req);
    return ok({ total: b.sources.length,
                lenses: b.lenses.map((l) => ({ ...l, groups: l.groups.map(({ idx: _idx, ...g }) => g) })) });
  });

  dual(router, 'get', '/library/shelf', async (req, env) => {
    const url = new URL(req.url);
    const b = await pick(env, req);
    const lens = b.lenses.find((l) => l.key === url.searchParams.get('lens'));
    const shelf = lens?.groups.find((g) => g.key === url.searchParams.get('key'));
    if (!lens || !shelf) return notFound('library shelf');
    const { idx, ...card } = shelf;
    return ok({ lens: { key: lens.key, title: lens.title }, shelf: card, sources: idx.map((i) => b.sources[i]) });
  });

  dual(router, 'get', '/library/search', async (req, env) => {
    const q = fold(new URL(req.url).searchParams.get('q')).trim();
    if (!q) return ok({ total: 0, sources: [] });
    const b = await pick(env, req);
    // every word asked must be found (in any order) — "gray liberalism", "ghazali ihya"
    const words = q.split(/\s+/).filter(Boolean);
    const hits = b.sources.filter((s, i) => { const h = `${b.haystack[i]} · ${fold((s as { source_type_label?: string }).source_type_label)}`;
      return words.every((w) => h.includes(w)); });
    return ok({ total: hits.length, sources: hits.slice(0, 200) });
  });

  router.get('/worldview/sources/:id', async (_req, env, { id }) => {
    const repo   = new SourceRepo(env.DB_WV);
    const source = await repo.findById(id);
    if (!source) return notFound(`source ${id}`);

    return ok({ ...withSourceTypeLabel(source), units: (await repo.allUnits(id)).map(withUnitTypeLabel) });
  });

  router.get('/wv/sources/:id', async (_req, env, { id }) => {
    const repo   = new SourceRepo(env.DB_WV);
    const source = await repo.findById(id);
    if (!source) return notFound(`source ${id}`);
    const units = (await repo.allUnits(id)).map(withUnitTypeLabel);
    // A video, talk or book with no chapters of its own may live in an arc as a text with its
    // video and script: name that reader so the page opens there instead of an empty contents list.
    // A recorded talk opens at its full script even when it also has an older digest in parts.
    const talk = (source as { source_type?: string | null }).source_type === 'video';
    const reader = units.length && !talk ? null : await env.DB_WV.prepare(
      `SELECT u.id FROM wv_corpus_units u JOIN wv_scriptural_corpora c ON c.id = u.corpus_id
        WHERE json_extract(c.meta_json, '$.wv_source_id') = ? ORDER BY u.unit_index LIMIT 1`,
    ).bind(id).first<{ id: string }>();
    // a video with no script yet still plays, in place: its YouTube id, read off its link
    const yt = !units.length && !reader ? String((source as { url?: string | null }).url ?? '')
      .match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/)?.[1] : undefined;
    return ok({ ...withSourceTypeLabel(source), units, reader_unit: reader?.id ?? null,
      watch: yt ? { provider: 'youtube', id: yt } : null });
  });

  router.post('/worldview/source', async (req, env) => {
    const b = await req.json() as Record<string, unknown>;
    if (!b.title) return badRequest('title required');
    return created(await new SourceRepo(env.DB_WV).create({
      title:          String(b.title),
      title_ar:       (b.title_ar as string | null) ?? null,
      source_type:    b.source_type  ? String(b.source_type)  : undefined,
      source_domain:  b.source_domain ? String(b.source_domain) : undefined,
      tradition_id:   (b.tradition_id as string | null) ?? null,
      language:       b.language ? String(b.language) : undefined,
      published_year: b.published_year ? Number(b.published_year) : undefined,
      publisher:      (b.publisher as string | null) ?? null,
      description_md: (b.description_md as string | null) ?? null,
      url:            (b.url as string | null) ?? null,
      slug:           (b.slug as string | null) ?? null,
    }));
  });

  router.put('/worldview/source', async (req, env) => {
    const b = await req.json() as Record<string, unknown>;
    if (!b.id) return badRequest('id required');
    const row = await new SourceRepo(env.DB_WV).patch(String(b.id), {
      title:          b.title          as string | undefined,
      title_ar:       b.title_ar       as string | null | undefined,
      source_type:    b.source_type    as string | undefined,
      source_domain:  b.source_domain  as string | undefined,
      tradition_id:   b.tradition_id   as string | null | undefined,
      language:       b.language       as string | undefined,
      published_year: b.published_year != null ? Number(b.published_year) : undefined,
      publisher:      b.publisher      as string | null | undefined,
      description_md: b.description_md as string | null | undefined,
      url:            b.url            as string | null | undefined,
      slug:           b.slug           as string | null | undefined,
    });
    return row ? ok(row) : notFound(`source ${b.id}`);
  });

  router.get('/worldview/units/:id', async (_req, env, { id }) => {
    const unit = await new SourceRepo(env.DB_WV).findUnitById(id);
    if (!unit) return notFound(`unit ${id}`);

    let meta: Record<string, unknown> | null = null;
    if (typeof unit.meta_json === 'string') {
      try { meta = JSON.parse(unit.meta_json) as Record<string, unknown>; } catch { meta = null; }
    }

    const blockRows = await query<Record<string, unknown>>(
      env.DB_WV,
      `SELECT id, parent_block_id, block_type, heading_level, order_index, text, cite,
              href, label, src, alt, title, ordered, items_json, table_json, anchor_slug, meta_json
         FROM wv_unit_blocks
        WHERE source_unit_id = ?
        ORDER BY order_index`,
      [id],
    ).catch(softFail([]));

    const parseJson = (v: unknown): unknown => {
      if (typeof v !== 'string') return undefined;
      try { return JSON.parse(v); } catch { return undefined; }
    };
    const assembledBlocks = blockRows.map((r) => {

      const full = parseJson(r['meta_json']);
      if (full && typeof full === 'object' && !Array.isArray(full)) return full;
      const table = parseJson(r['table_json']) as { headerRow?: unknown; rows?: unknown } | undefined;
      return {
        type: r['block_type'],
        level: r['heading_level'] ?? undefined,
        text: r['text'] ?? undefined,
        cite: r['cite'] ?? undefined,
        href: r['href'] ?? undefined,
        label: r['label'] ?? undefined,
        src: r['src'] ?? undefined,
        alt: r['alt'] ?? undefined,
        title: r['title'] ?? undefined,
        ordered: r['ordered'] == null ? undefined : !!r['ordered'],
        items: parseJson(r['items_json']) ?? undefined,
        headerRow: table?.headerRow ?? undefined,
        rows: table?.rows ?? undefined,
      };
    });

    const attachments = await query<Record<string, unknown>>(
      env.DB_WV,
      `SELECT id, attachment_type, target_ref, target_kind, title, subtitle, summary,
              thumbnail_url, media_url, duration_sec, locator, link_role, order_index, block_ref, meta_json
         FROM wv_unit_attachments
        WHERE source_unit_id = ? AND status = 'active'
        ORDER BY attachment_type, order_index, created_at`,
      [id],
    ).catch(softFail([]));

    const byType = (type: string) => attachments.filter((a) => a['attachment_type'] === type);

    const poemMeta = (meta?.['poem'] && typeof meta['poem'] === 'object'
      ? meta['poem'] as Record<string, unknown>
      : null);
    const video = (meta?.['video'] && typeof meta['video'] === 'object'
      ? meta['video'] as Record<string, unknown>
      : null);
    let poemBlocks: unknown[] = [];
    let poemOut: Record<string, unknown> | null = null;
    if (poemMeta && Array.isArray(poemMeta['couplets'])) {
      const couplets = poemMeta['couplets'] as Record<string, unknown>[];
      const lang = (poemMeta['lang'] as string) ?? 'fa';
      const dir = (poemMeta['dir'] as string) ?? 'rtl';
      poemBlocks = couplets.map((c) => {
        const translations: Record<string, unknown>[] = [];
        if (Array.isArray(c['ur'])) translations.push({ lang: 'ur', label: 'اردو', dir: 'rtl', script: 'nastaliq', lines: c['ur'] });
        else if (typeof c['ur'] === 'string') translations.push({ lang: 'ur', label: 'اردو', dir: 'rtl', script: 'nastaliq', text: c['ur'] });
        if (typeof c['en'] === 'string') translations.push({ lang: 'en', label: 'English', dir: 'ltr', text: c['en'] });
        return {
          type: 'couplet',
          n: c['n'],
          lang,
          dir,
          hemistichs: [c['m1'], c['m2']].filter((x) => x != null),
          translations,
          vocab: Array.isArray(c['vocab']) ? c['vocab'] : undefined,
        };
      });
      const declaredLayers = Array.isArray(poemMeta['layers']) ? poemMeta['layers'] : null;
      const seen = new Map<string, { lang: string; label?: string }>();
      for (const c of couplets) {
        if (c['ur'] != null) seen.set('ur', { lang: 'ur', label: 'اردو' });
        if (c['en'] != null) seen.set('en', { lang: 'en', label: 'English' });
        if (Array.isArray(c['vocab']) && c['vocab'].length) seen.set('vocab', { lang: 'vocab', label: 'مفردات' });
      }
      const allLayers = declaredLayers ? [...declaredLayers] : [...seen.values()];
      if (seen.has('vocab') && !allLayers.some((l) => (l as { lang?: string }).lang === 'vocab')) {
        allLayers.push({ lang: 'vocab', label: 'مفردات' });
      }
      poemOut = {
        ...poemMeta,
        subtitle: poemMeta['subtitle'] ?? meta?.['alt_name_en'] ?? null,
        recitationUrl: poemMeta['recitationUrl'] ?? video?.['url'] ?? null,
        reciter: poemMeta['reciter'] ?? video?.['reciter'] ?? null,
        layers: allLayers,
      };
    }

    return ok({
      ...withUnitTypeLabel(unit),
      readingBlocks: assembledBlocks.length
        ? assembledBlocks
        : (meta?.['readingBlocks'] ?? (poemBlocks.length ? poemBlocks : null)),
      readingBody:   meta?.['readingBody']   ?? null,
      locatorLabel:  meta?.['locatorLabel']  ?? null,
      poem:          poemOut ?? meta?.['poem'] ?? null,
      documents: byType('document'),
      content:   byType('content'),
      episodes:  byType('episode'),
    });
  });

  router.post('/worldview/unit', async (req, env) => {
    const b = await req.json() as Record<string, unknown>;
    if (!b.source_id) return badRequest('source_id required');
    return created(await new SourceRepo(env.DB_WV).createUnit({
      source_id:      String(b.source_id),
      parent_id:      (b.parent_id as string | null) ?? null,
      unit_type:      b.unit_type ? String(b.unit_type) : undefined,
      title:          (b.title as string | null) ?? null,
      unit_index:     b.unit_index != null ? Number(b.unit_index) : undefined,
      page_start:     b.page_start != null ? Number(b.page_start) : undefined,
      page_end:       b.page_end   != null ? Number(b.page_end)   : undefined,
      text_excerpt:   (b.text_excerpt   as string | null) ?? null,
      description_md: (b.description_md as string | null) ?? null,
    }));
  });

  router.put('/worldview/unit', async (req, env) => {
    const b = await req.json() as Record<string, unknown>;
    if (!b.id) return badRequest('id required');
    const unit = await new SourceRepo(env.DB_WV).patchUnit(String(b.id), {
      title:          b.title          as string | null | undefined,
      unit_type:      b.unit_type      as string | undefined,
      unit_index:     b.unit_index != null ? Number(b.unit_index) : undefined,
      page_start:     b.page_start != null ? Number(b.page_start) : undefined,
      page_end:       b.page_end   != null ? Number(b.page_end)   : undefined,
      text_excerpt:   b.text_excerpt   as string | null | undefined,
      description_md: b.description_md as string | null | undefined,
    });
    return unit ? ok(unit) : notFound(`unit ${b.id}`);
  });

  router.get('/wv/sources/:id/units', async (req, env, { id }) => {
    const url  = new URL(req.url);
    const page = await new SourceRepo(env.DB_WV).units(id, parsePagination(url));
    return paginated({ ...page, rows: page.rows.map(withUnitTypeLabel) });
  });

  router.get('/worldview/units/:id/annotations', async (_req, env, { id }) => {
    const nodeScopeSql = `
      SELECT n.id
      FROM wv_nodes n
      WHERE json_extract(n.data_json, '$.source_unit_id') = ?
         OR json_extract(n.meta_json, '$.source_unit_id') = ?
    `;

    const [highlights, notes, wv, wv_node_edges, wv_evidence_links] = await Promise.all([
      query(env.DB_WV, `
        SELECT
          id,
          highlight_type AS note_kind,
          note AS title,
          text_excerpt AS body_md,
          text_excerpt AS excerpt_text,
          locator,
          color,
          created_at,
          'highlight' AS source
        FROM wv_highlights
        WHERE source_unit_id = ?
        ORDER BY created_at
      `, [id]),
      query(env.DB_WV, `
        SELECT
          id,
          note_type AS note_kind,
          title,
          body_md,
          json_extract(meta_json, '$.excerpt_text') AS excerpt_text,
          json_extract(meta_json, '$.locator') AS locator,
          created_at
        FROM wv_notes
        WHERE json_extract(meta_json, '$.source_unit_id') = ?
        ORDER BY created_at
      `, [id]),
      query(env.DB_WV, `
        SELECT
          id,
          node_type,
          title,
          COALESCE(json_extract(data_json, '$.text_plain'), summary, title) AS text_plain,
          summary,
          json_extract(data_json, '$.slug') AS slug,
          data_json,
          meta_json,
          created_at
        FROM wv_nodes
        WHERE json_extract(data_json, '$.source_unit_id') = ?
           OR json_extract(meta_json, '$.source_unit_id') = ?
        ORDER BY created_at
      `, [id, id]),
      query(env.DB_WV, `
        SELECT
          e.id,
          e.from_node_id,
          e.to_node_id,
          e.relation_type,
          e.weight AS strength,
          e.note,
          e.meta_json,
          e.created_at
        FROM wv_node_edges e
        WHERE e.from_node_id IN (${nodeScopeSql})
           OR e.to_node_id IN (${nodeScopeSql})
        ORDER BY e.created_at
      `, [id, id, id, id]),
      query(env.DB_WV, `
        SELECT
          id,
          json_extract(meta_json, '$.source_type') AS source_type,
          json_extract(meta_json, '$.source_ref_id') AS source_id,
          json_extract(meta_json, '$.target_node_id') AS target_node_id,
          json_extract(meta_json, '$.relation') AS relation,
          excerpt AS evidence_text,
          locator,
          title AS note,
          meta_json,
          created_at
        FROM wv_evidence_items
        WHERE source_unit_id = ?
           OR json_extract(meta_json, '$.source_unit_id') = ?
        ORDER BY created_at
      `, [id, id]),
    ]);

    const labelledHighlights = highlights.map(withNoteKindLabel);
    return ok({
      unit_id: id,
      annotations: labelledHighlights,
      highlights: labelledHighlights,
      notes: notes.map(withNoteKindLabel),
      wv: wv.map(withEraShortLabel),
      wv_node_edges,
      wv_evidence_links,
    });
  });

  router.get('/worldview/workflow', async (_req, env) => {
    const sources = await new SourceRepo(env.DB_WV).workflowSources();
    return ok({ sources });
  });

  router.post('/wv/sources', async (req, env) => {
    const b = await req.json() as Record<string, unknown>;
    if (!b.title) return badRequest('title required');
    return created(await new SourceRepo(env.DB_WV).create({
      title:         String(b.title),
      source_domain: b.source_domain ? String(b.source_domain) : undefined,
      tradition_id:  (b.tradition_id as string | null) ?? null,
      language:      b.language ? String(b.language) : undefined,
    }));
  });
}
