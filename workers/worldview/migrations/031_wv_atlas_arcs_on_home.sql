-- 031: Arcs out of People & Library ▸ The store, onto the Atlas home itself (owner 2026-12-20: "Move outside
-- directly under atlas home"). A top-level shelf marked `home` holds it: the home shows its doors; no room lists it.
INSERT OR IGNORE INTO wv_atlas (id, parent_id, kind, title, title_ar, tagline, sort_order, status, meta_json)
VALUES ('AT:home', NULL, 'shelf', 'On the home', NULL, 'Doors shown on the Atlas home itself', 0, 'live', '{"home": 1}');
UPDATE wv_atlas SET parent_id = 'AT:home', sort_order = 0, updated_at = datetime('now') WHERE id = 'AT:people.store.arcs';
