import Database from 'better-sqlite3';

export interface FakeD1 {
  prepare(sql: string): {
    bind(...params: unknown[]): {
      all<T>(): Promise<{ results: T[] }>;
      first<T>(): Promise<T | null>;
      run(): Promise<{ success: boolean; meta: { changes: number } }>;
    };
  };
  /** D1's batch: every statement in one transaction, all or none. */
  batch(stmts: Array<{ run(): Promise<{ success: boolean; meta: { changes: number } }> }>): Promise<unknown[]>;
}

export function fakeD1(setup: (db: Database.Database) => void): FakeD1 {
  const db = new Database(':memory:');
  setup(db);
  return {
    async batch(stmts) {
      db.exec('BEGIN');
      try { const out = []; for (const s of stmts) out.push(await s.run()); db.exec('COMMIT'); return out; }
      catch (e) { db.exec('ROLLBACK'); throw e; }
    },
    prepare(sql: string) {
      const stmt = db.prepare(sql);
      return {
        bind(...params: unknown[]) {
          return {
            async all<T>() { return { results: stmt.all(...params) as T[] }; },
            async first<T>() { return (stmt.get(...params) as T) ?? null; },
            async run() { const r = stmt.run(...params); return { success: true, meta: { changes: r.changes } }; },
          };
        },
      };
    },
  };
}
