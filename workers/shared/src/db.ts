import type { PaginateOptions, PaginatedRows } from './types';

// D1 refuses a query when it is busy ("D1 DB is overloaded", code 7429), often only for a moment. A read is asked
// again after a short wait, so the reader sees the page, not an error screen. Never a write.
const RETRY_WAITS_MS = [300, 900, 2000];
const isRead = (sql: string) => /^\s*SELECT\b/i.test(sql);
const isBusy = (e: unknown) => /overloaded|\b7429\b/i.test(String((e as Error)?.message ?? e));

export async function retryBusy<T>(sql: string, run: () => Promise<T>, waits: number[] = RETRY_WAITS_MS): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await run(); } catch (e) {
      if (i >= waits.length || !isRead(sql) || !isBusy(e)) throw e;
      await new Promise((r) => setTimeout(r, waits[i] * (0.75 + Math.random() / 2)));   // spread, not all at once
    }
  }
}

export async function query<T = Record<string, unknown>>(
  db: D1Database,
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const result = await retryBusy(sql, () => db.prepare(sql).bind(...params).all<T>());
  return result.results ?? [];
}

export async function queryOne<T = Record<string, unknown>>(
  db: D1Database,
  sql: string,
  params: unknown[] = [],
): Promise<T | null> {
  const row = await retryBusy(sql, () => db.prepare(sql).bind(...params).first<T>());
  return row ?? null;
}

export async function execute(
  db: D1Database,
  sql: string,
  params: unknown[] = [],
): Promise<D1Result> {
  return db.prepare(sql).bind(...params).run();
}

export async function executeBatch(
  db: D1Database,
  statements: Array<{ sql: string; params?: unknown[] }>,
): Promise<D1Result[]> {
  const prepared = statements.map(({ sql, params = [] }) =>
    db.prepare(sql).bind(...params),
  );
  return db.batch(prepared);
}

export async function paginate<T = Record<string, unknown>>(
  db: D1Database,
  sql: string,
  countSql: string,
  params: unknown[] = [],
  opts: PaginateOptions = {},
): Promise<PaginatedRows<T>> {
  const page = Math.max(1, opts.page ?? 1);
  const per_page = Math.min(100, Math.max(1, opts.per_page ?? 20));
  const offset = (page - 1) * per_page;

  const [rows, countRow] = await Promise.all([
    query<T>(db, `${sql} LIMIT ? OFFSET ?`, [...params, per_page, offset]),
    queryOne<{ count: number }>(db, countSql, params),
  ]);

  const total = countRow?.count ?? 0;
  return { rows, total, page, per_page, has_more: offset + rows.length < total };
}

export async function exists(
  db: D1Database,
  sql: string,
  params: unknown[] = [],
): Promise<boolean> {
  const row = await db.prepare(sql).bind(...params).first<{ n: number }>();
  return (row?.n ?? 0) > 0;
}

/** `?,?,?` — n bind placeholders for an IN (...) list. */
export function placeholders(n: number): string {
  return Array(n).fill('?').join(',');
}

/** Split xs into runs of at most `size`, to stay under D1's bind-parameter cap. */
export function chunked<T>(xs: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < xs.length; i += size) out.push(xs.slice(i, i + size));
  return out;
}
