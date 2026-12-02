-- The root and word pages' ONE source, as one recursive tree of nodes (owner, 2026-12-02: "everything from root-layer
-- presentation nodes — one source, faster, QR as links lazy-loaded … recursive, node-based, not many tables").
-- A page is a tree: the page node (its head) → its part bands → their sections → sub-sections, to any depth. Every node
-- names the AL root layer it presents and carries its body as reader markdown; page_id gathers a page in one read.
-- Built from the layers (which carry their books) by the build step; the pages only read these rows.
DROP TABLE IF EXISTS ar_ling_present_node;
CREATE TABLE ar_ling_present_node (
  id TEXT PRIMARY KEY,                                         -- PN:<scope>:<key>[:<path>]
  parent_id TEXT REFERENCES ar_ling_present_node(id) ON DELETE CASCADE,   -- NULL for a page node
  page_id TEXT NOT NULL,                                       -- the page node's id (itself for a page node)
  seq INTEGER NOT NULL,                                        -- order within the page, depth-first
  depth INTEGER NOT NULL DEFAULT 0,                            -- 0 page · 1 band · 2 section · 3 sub-section …
  kind TEXT NOT NULL,                                          -- page · band · section · block
  scope TEXT NOT NULL CHECK (scope IN ('root', 'lemma')),
  root_norm TEXT NOT NULL,
  lemma_id TEXT,
  sub_code TEXT REFERENCES ar_ling_reg_sub_layer(sub_code),    -- the root layer this node presents
  title_en TEXT, title_ar TEXT, icon TEXT, anchor TEXT,
  body_md TEXT NOT NULL DEFAULT '',                            -- reader markdown, ready to show
  head_json TEXT CHECK (head_json IS NULL OR json_valid(head_json)),           -- page node: title, kicker, badge, facts, voice
  -- every reference the node makes, typed, for backlinks (owner: "all references in JSON per node"):
  -- [{"t":"lexicon","source":"lane_lexicon","root":"كتب"}, {"t":"quran","ref":"2:183"}, {"t":"tafsir","book":"razi","ref":"40:2"},
  --  {"t":"irab","book":…,"ref":…}, {"t":"lemma","id":"AL:…"}, {"t":"root","id":"كتب"}, {"t":"deck"|"essay"|"episode"|"doc","id":…}]
  refs_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(refs_json)),
  build_v TEXT NOT NULL,
  built_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX ar_ling_present_node_page ON ar_ling_present_node (page_id, seq);
CREATE INDEX ar_ling_present_node_parent ON ar_ling_present_node (parent_id, seq);

-- Backlinks, from the nodes themselves: each reference a node makes, one row each — "what points at 2:183?",
-- "which pages cite Lane on كتب?" — with no second table to keep in step.
DROP VIEW IF EXISTS ar_ling_present_backlink_v;
CREATE VIEW ar_ling_present_backlink_v AS
SELECT n.id AS node_id, n.page_id, n.scope, n.root_norm, n.lemma_id, n.sub_code, n.anchor,
       json_extract(r.value, '$.t') AS ref_type,
       COALESCE(json_extract(r.value, '$.ref'), json_extract(r.value, '$.id'), json_extract(r.value, '$.root')) AS ref_key,
       json_extract(r.value, '$.source') AS ref_source, json_extract(r.value, '$.book') AS ref_book
  FROM ar_ling_present_node n, json_each(n.refs_json) r;
