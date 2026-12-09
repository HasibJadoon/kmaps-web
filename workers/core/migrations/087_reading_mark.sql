-- Active Reading's queue (owner 2026-12-10): reading the muṣḥaf, a word's bar queues what needs going deeper —
-- the word, its root, an expression (a span of words), its grammar, the āyah's tafsīr — "it will just appear in queue";
-- kind 'read' is the "last reading done" bookmark, one per sūra. Finished Reading and the Sūra index show the queue
-- sūra by sūra (the weak spots) and drill it as the reader's own set, to deepen and memorise it.
-- A new table, not a carrier: core_srs_card would put these in review and every card count (they are not drills),
-- core_quiz_pool_item only holds drill refs. One row a mark; logging it again keeps the one row.
CREATE TABLE IF NOT EXISTS core_reading_mark (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  user_ref    TEXT NOT NULL,
  module      TEXT NOT NULL DEFAULT 'QR' CHECK (module IN ('QR','AR')),
  kind        TEXT NOT NULL CHECK (kind IN ('word','expression','grammar','root','tafsir','read')),
  surah       INTEGER NOT NULL,
  ayah        INTEGER NOT NULL,
  word_from   INTEGER NOT NULL DEFAULT 0,   -- word positions in the āyah (0 = the whole āyah)
  word_to     INTEGER NOT NULL DEFAULT 0,
  text_ar     TEXT,
  root        TEXT,
  lemma       TEXT,
  state       TEXT NOT NULL DEFAULT 'queued' CHECK (state IN ('queued','done')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  done_at     TEXT,
  UNIQUE (user_ref, module, kind, surah, ayah, word_from, word_to)
);
CREATE INDEX IF NOT EXISTS idx_core_reading_mark_user ON core_reading_mark(user_ref, module, surah, ayah);
