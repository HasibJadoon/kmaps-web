-- 0227 · The node index over the root layers (owner, 2026-12-02: "make this recursive node-based … which is good for
-- long-term roots data?" — answer: typed tables stay the store; this index makes every row a node).
--
-- ar_ling_node        one row per carrier row: its parent (root → lemma → sense → arc → step → attestation …), the global
--                     root id (ar_ling_roots.id = qr_word_occurrence.root_uid), the layer (band code) and where it lives.
--                     Walk it with a recursive CTE; sense gaps with one GROUP BY. Rebuilt by
--                     kmaps-resources/scripts/grammar/node_index_sync.py — never edited by hand.
-- ar_ling_node_attr_def / ar_ling_node_attr
--                     the long tail: a rare, sparse attribute is a registry row + values here, not a new table or column.
--                     When an attribute grows (many roots, needs joins or constraints) it moves to a typed table.

CREATE TABLE IF NOT EXISTS ar_ling_node (
  node_id     TEXT PRIMARY KEY,              -- '<carrier>|<row id>'; the root itself is 'ar_ling_roots|<id>'
  parent_id   TEXT,                          -- node_id of the parent; NULL only for a root
  root_id     TEXT NOT NULL,                 -- global AL root id
  layer_code  TEXT NOT NULL,                 -- ar_ling_reg_sub_layer.sub_code (00-CORE for the root, 200-LEM for lemmas …)
  kind        TEXT NOT NULL,                 -- root | lemma | form | sense | arc | step | attestation | government | …
  carrier     TEXT NOT NULL,                 -- the typed table that holds the row
  carrier_id  TEXT NOT NULL,                 -- its primary key there
  label       TEXT,                          -- a short human label (Arabic first)
  status      TEXT,                          -- the carrier row's status, copied
  source_slug TEXT,                          -- the carrier row's source, copied when it has one
  synced_at   TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_al_node_root_layer ON ar_ling_node (root_id, layer_code);
CREATE INDEX IF NOT EXISTS ix_al_node_parent ON ar_ling_node (parent_id);
CREATE INDEX IF NOT EXISTS ix_al_node_carrier ON ar_ling_node (carrier, carrier_id);

CREATE TABLE IF NOT EXISTS ar_ling_node_attr_def (
  attr_key    TEXT PRIMARY KEY,              -- 'gov.passive_by_harf', 'sense.register' …
  value_kind  TEXT NOT NULL CHECK (value_kind IN ('text', 'number', 'json', 'ref', 'bool')),
  layer_code  TEXT NOT NULL,                 -- the band it belongs to
  applies_to  TEXT NOT NULL DEFAULT '*',     -- node kind(s) it may sit on, comma list or '*'
  name_en     TEXT NOT NULL, name_ar TEXT, name_ur TEXT,
  gt_term_id  TEXT,                          -- the GT term it expresses, when there is one
  note_en     TEXT,
  status      TEXT NOT NULL DEFAULT 'live',
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ar_ling_node_attr (
  node_id     TEXT NOT NULL REFERENCES ar_ling_node (node_id),
  attr_key    TEXT NOT NULL REFERENCES ar_ling_node_attr_def (attr_key),
  seq         INTEGER NOT NULL DEFAULT 0,    -- several values of one attribute
  value_text  TEXT,
  value_num   REAL,
  value_json  TEXT CHECK (value_json IS NULL OR json_valid(value_json)),
  value_ref   TEXT,                          -- a node_id, GT id or āyah key
  source_slug TEXT, source_ref TEXT,         -- every value carries where it came from
  status      TEXT NOT NULL DEFAULT 'draft',
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (node_id, attr_key, seq)
);
CREATE INDEX IF NOT EXISTS ix_al_node_attr_key ON ar_ling_node_attr (attr_key);

-- a root's whole tree, any depth:
--   WITH RECURSIVE t(node_id, depth) AS (SELECT 'ar_ling_roots|<id>', 0 UNION ALL
--     SELECT n.node_id, t.depth + 1 FROM ar_ling_node n JOIN t ON n.parent_id = t.node_id)
--   SELECT n.* FROM t JOIN ar_ling_node n USING (node_id);
-- every root's gaps:
--   SELECT r.root_id, s.sub_code FROM (SELECT DISTINCT root_id FROM ar_ling_node) r CROSS JOIN ar_ling_reg_sub_layer s
--   WHERE NOT EXISTS (SELECT 1 FROM ar_ling_node n WHERE n.root_id = r.root_id AND n.layer_code = s.sub_code);
