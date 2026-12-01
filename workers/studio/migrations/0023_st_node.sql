-- 0023 · The Studio as one recursive tree of nodes (owner, 2026-12-01: "easy is node base recursive, with a JSON column
-- for structure"). Studio → channel (Burhan · Do Zāwiya) → domain (Qurʾān · Arabic · Worldview) → groups to any depth →
-- series. Each node's `structure_json` (views, tabs, anything a level needs) is inherited by the nodes under it, so a
-- level is configured once. A series both channels record is two nodes pointing at the same series (`ref`), each showing
-- that channel's episodes. Adding a series or a group anywhere is one node. Authored as a nested tree in kmaps-resources
-- docs/studio/registry/library.json (`tree`) and flattened into these rows by `studio.py registry sync`.
-- Supersedes st_series_group / st_series.group_ref (0021), which are no longer read.

CREATE TABLE IF NOT EXISTS st_node (
  id              TEXT PRIMARY KEY,               -- N:burhan · N:burhan:QR · N:burhan:QR:suras · N:burhan:QR:suras:bh-films
  parent_ref      TEXT REFERENCES st_node(id),    -- NULL = the Studio
  kind            TEXT NOT NULL,                  -- studio | channel | domain | group | series
  ref             TEXT,                           -- SHOW:… for a channel, QR/AR/WV for a domain, SER:… for a series
  label_key       TEXT,                           -- st_label; a series node may leave it to its series
  seq             INTEGER NOT NULL DEFAULT 0,
  structure_json  TEXT NOT NULL DEFAULT '{}'      -- views, tabs … inherited downwards
);
CREATE INDEX IF NOT EXISTS idx_st_node_parent ON st_node(parent_ref, seq);
