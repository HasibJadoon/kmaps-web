import { query, queryOne, execute, paginate } from '../../../shared/src/db';
import { typedId } from '../../../shared/src/ulid';
import type { PaginateOptions } from '../../../shared/src/types';

export interface WvSource {
  id: string;
  slug: string | null;
  title: string;
  title_ar: string | null;
  source_type: string;
  source_domain: string;
  tradition_id: string | null;
  language: string | null;
  published_year: number | null;
  publisher: string | null;
  doi: string | null;
  url: string | null;
  description_md: string | null;
  created_at: string;
  updated_at: string;
  /** The author as a row, where he has one: core_person.id. */
  person_ref: string | null;
  cover: string | null;
  rating: number | null;
}

export interface WvSourceUnit {
  id: string;
  source_id: string;
  parent_id: string | null;
  unit_type: string;
  title: string | null;
  unit_index: number | null;
  page_start: number | null;
  page_end: number | null;
  text_excerpt: string | null;
  description_md: string | null;
  meta_json: string | null;
  created_at: string;
}

export interface WvSourceChunk {
  id: string;
  source_id: string;
  source_unit_id: string | null;
  chunk_index: number;
  heading_norm: string | null;
  page_no: number | null;
  token_count: number | null;
  text_content: string;
  chunk_kind: string | null;
  is_embedded: number;
  created_at: string;
}

export interface SourceCreate {
  title: string;
  title_ar?: string | null;
  source_type?: string;
  source_domain?: string;
  tradition_id?: string | null;
  language?: string;
  published_year?: number | null;
  publisher?: string | null;
  description_md?: string | null;
  url?: string | null;
  slug?: string | null;
}

export interface SourcePatch {
  title?: string;
  title_ar?: string | null;
  source_type?: string;
  source_domain?: string;
  tradition_id?: string | null;
  language?: string;
  published_year?: number | null;
  publisher?: string | null;
  description_md?: string | null;
  url?: string | null;
  slug?: string | null;
}

export interface UnitCreate {
  source_id: string;
  parent_id?: string | null;
  unit_type?: string;
  title?: string | null;
  unit_index?: number | null;
  page_start?: number | null;
  page_end?: number | null;
  text_excerpt?: string | null;
  description_md?: string | null;
}

export interface UnitPatch {
  title?: string | null;
  unit_type?: string;
  unit_index?: number | null;
  page_start?: number | null;
  page_end?: number | null;
  text_excerpt?: string | null;
  description_md?: string | null;
}

// `author` is derived, not stored: the corpus grew with the poet under
// different keys — a creator for the Persian books, a poet for the dīwāns —
// and the shelf wants one name to group by.
export const SRC_COLS = `
  id, slug, title, title_ar, source_type, source_domain,
  tradition_id, language, published_year, publisher, doi, url,
  description_md, created_at, updated_at, person_ref,
  json_extract(meta_json, '$.book.cover')  AS cover,
  json_extract(meta_json, '$.book.rating') AS rating,
  COALESCE(json_extract(meta_json, '$.poet_en'), json_extract(meta_json, '$.creator'),
           json_extract(meta_json, '$.author'), json_extract(meta_json, '$.poet'),
           json_extract(meta_json, '$.speaker')) AS author,
  json_extract(meta_json, '$.poet') AS author_ar
`.trim().replace(/\n\s+/g, ' ');

const UNIT_COLS = `
  id, source_id, parent_id, unit_type, title, unit_index,
  page_start, page_end, text_excerpt, description_md, meta_json, created_at
`.trim().replace(/\n\s+/g, ' ');

const CHUNK_COLS = `
  id, source_id, source_unit_id, chunk_index, heading_norm,
  page_no, token_count, text_content, chunk_kind, is_embedded, created_at
`.trim().replace(/\n\s+/g, ' ');

/** A weaker copy of a work is kept but not shelved: meta_json.hidden (its `kept_as` names the copy shown). */
export const SHELVED = `ifnull(json_extract(meta_json, '$.hidden'), 0) = 0`;

export class SourceRepo {
  constructor(private db: D1Database) {}

  list(opts: {
    domain?: string | null;
    source_type?: string | null;
    tradition_id?: string | null;
    search?: string | null;
  } & PaginateOptions = {}) {
    const { domain, source_type, tradition_id } = opts;
    const conds: string[]  = [];
    const params: unknown[] = [];
    if (domain)       { conds.push('source_domain = ?');  params.push(domain); }
    if (source_type)  { conds.push('source_type = ?');    params.push(source_type); }
    if (tradition_id) { conds.push('tradition_id = ?');   params.push(tradition_id); }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    return paginate<WvSource>(
      this.db,
      `SELECT ${SRC_COLS} FROM wv_sources ${where} ORDER BY title`,
      `SELECT COUNT(*) AS count FROM wv_sources ${where}`,
      params, opts,
    );
  }

  /** The Library's index: every stored work (arcs are routes, not works), light — no description, no dates of the
   *  row. One answer the app keeps whole, so the Library opens at once and searches all of it; a work's own page
   *  (GET /sources/:id) brings the rest when it is opened. */
  libraryIndex(): Promise<WvSource[]> {
    return query<WvSource>(this.db, `
      SELECT id, slug, title, title_ar, source_type, source_domain, tradition_id, language, published_year,
             publisher, url, person_ref,
             json_extract(meta_json, '$.book.cover') AS cover, json_extract(meta_json, '$.book.rating') AS rating,
             COALESCE(json_extract(meta_json, '$.poet_en'), json_extract(meta_json, '$.creator'),
                      json_extract(meta_json, '$.author'), json_extract(meta_json, '$.poet'),
                      json_extract(meta_json, '$.speaker')) AS author,
             json_extract(meta_json, '$.poet') AS author_ar, json_extract(meta_json, '$.century') AS century,
             json_extract(meta_json, '$.domains') AS domains, json_extract(meta_json, '$.traditions') AS traditions
        FROM wv_sources WHERE ifnull(source_type, '') <> 'arc' AND ${SHELVED} ORDER BY title`);
  }

  findById(id: string): Promise<WvSource | null> {
    return queryOne<WvSource>(
      this.db, `SELECT ${SRC_COLS} FROM wv_sources WHERE id = ?`, [id],
    );
  }

  findByIds(ids: string[]): Promise<WvSource[]> {
    return query<WvSource>(
      this.db, `SELECT ${SRC_COLS} FROM wv_sources WHERE id IN (SELECT value FROM json_each(?))`, [JSON.stringify(ids)],
    );
  }

  findBySlug(slug: string): Promise<WvSource | null> {
    return queryOne<WvSource>(
      this.db, `SELECT ${SRC_COLS} FROM wv_sources WHERE slug = ?`, [slug],
    );
  }

  async create(input: SourceCreate): Promise<WvSource> {
    const id  = typedId('WV');
    const now = new Date().toISOString();
    await execute(
      this.db,
      `INSERT INTO wv_sources
         (id, slug, title, title_ar, source_type, source_domain,
          tradition_id, language, published_year, publisher, url,
          description_md, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.slug ?? null,
        input.title,
        input.title_ar ?? null,
        input.source_type ?? 'book',
        input.source_domain ?? 'general',
        input.tradition_id ?? null,
        input.language ?? 'en',
        input.published_year ?? null,
        input.publisher ?? null,
        input.url ?? null,
        input.description_md ?? null,
        now, now,
      ],
    );
    return (await this.findById(id))!;
  }

  async patch(id: string, patch: SourcePatch): Promise<WvSource | null> {
    const now  = new Date().toISOString();
    const sets: string[]  = ['updated_at = ?'];
    const vals: unknown[] = [now];

    const MAP: [keyof SourcePatch, string][] = [
      ['title',          'title = ?'],
      ['title_ar',       'title_ar = ?'],
      ['source_type',    'source_type = ?'],
      ['source_domain',  'source_domain = ?'],
      ['tradition_id',   'tradition_id = ?'],
      ['language',       'language = ?'],
      ['published_year', 'published_year = ?'],
      ['publisher',      'publisher = ?'],
      ['description_md', 'description_md = ?'],
      ['url',            'url = ?'],
      ['slug',           'slug = ?'],
    ];
    for (const [key, sql] of MAP) {
      if (key in patch) { sets.push(sql); vals.push(patch[key] ?? null); }
    }
    vals.push(id);
    await execute(this.db, `UPDATE wv_sources SET ${sets.join(', ')} WHERE id = ?`, vals);
    return this.findById(id);
  }

  units(sourceId: string, opts: PaginateOptions = {}) {
    return paginate<WvSourceUnit>(
      this.db,
      `SELECT ${UNIT_COLS} FROM wv_source_units WHERE source_id = ?
       ORDER BY COALESCE(unit_index, 0), id`,
      `SELECT COUNT(*) AS count FROM wv_source_units WHERE source_id = ?`,
      [sourceId], opts,
    );
  }

  /// Every unit of a source, in reading order. A book is opened whole — its
  /// contents, and a recited dīwān played straight through — and the shared
  /// paging caps a page at 100, which cut Bal-e-Jibril (179 poems) in half.
  allUnits(sourceId: string): Promise<WvSourceUnit[]> {
    return query<WvSourceUnit>(this.db,
      `SELECT ${UNIT_COLS} FROM wv_source_units WHERE source_id = ?
       ORDER BY COALESCE(unit_index, 0), id LIMIT 5000`, [sourceId]);
  }

  findUnitById(id: string): Promise<WvSourceUnit | null> {
    return queryOne<WvSourceUnit>(
      this.db, `SELECT ${UNIT_COLS} FROM wv_source_units WHERE id = ?`, [id],
    );
  }

  async createUnit(input: UnitCreate): Promise<WvSourceUnit> {
    const id  = typedId('WV');
    const now = new Date().toISOString();
    await execute(
      this.db,
      `INSERT INTO wv_source_units
         (id, source_id, parent_id, unit_type, title, unit_index,
          page_start, page_end, text_excerpt, description_md, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.source_id,
        input.parent_id ?? null,
        input.unit_type ?? 'chapter',
        input.title ?? null,
        input.unit_index ?? null,
        input.page_start ?? null,
        input.page_end ?? null,
        input.text_excerpt ?? null,
        input.description_md ?? null,
        now,
      ],
    );
    return (await this.findUnitById(id))!;
  }

  async patchUnit(id: string, patch: UnitPatch): Promise<WvSourceUnit | null> {
    const sets: string[]  = [];
    const vals: unknown[] = [];

    const MAP: [keyof UnitPatch, string][] = [
      ['title',          'title = ?'],
      ['unit_type',      'unit_type = ?'],
      ['unit_index',     'unit_index = ?'],
      ['page_start',     'page_start = ?'],
      ['page_end',       'page_end = ?'],
      ['text_excerpt',   'text_excerpt = ?'],
      ['description_md', 'description_md = ?'],
    ];
    for (const [key, sql] of MAP) {
      if (key in patch) { sets.push(sql); vals.push(patch[key] ?? null); }
    }
    if (!sets.length) return this.findUnitById(id);

    vals.push(id);
    await execute(this.db, `UPDATE wv_source_units SET ${sets.join(', ')} WHERE id = ?`, vals);
    return this.findUnitById(id);
  }

  chunksBySource(
    sourceId: string,
    sourceUnitId?: string | null,
    opts: PaginateOptions = {},
  ) {
    const conds = ['source_id = ?'];
    const params: unknown[] = [sourceId];
    if (sourceUnitId) { conds.push('source_unit_id = ?'); params.push(sourceUnitId); }
    const where = `WHERE ${conds.join(' AND ')}`;
    return paginate<WvSourceChunk>(
      this.db,
      `SELECT ${CHUNK_COLS} FROM wv_source_chunks ${where} ORDER BY chunk_index`,
      `SELECT COUNT(*) AS count FROM wv_source_chunks ${where}`,
      params, opts,
    );
  }

  async workflowSources(): Promise<(WvSource & { unit_count: number })[]> {
    return query<WvSource & { unit_count: number }>(
      this.db,
      `SELECT
         s.id, s.slug, s.title, s.title_ar, s.source_type, s.source_domain,
         s.tradition_id, s.language, s.published_year, s.publisher,
         s.doi, s.url, s.description_md, s.created_at, s.updated_at,
         (SELECT COUNT(*) FROM wv_source_units u WHERE u.source_id = s.id) AS unit_count
       FROM wv_sources s
       ORDER BY s.updated_at DESC
       LIMIT 200`,
      [],
    );
  }
}
