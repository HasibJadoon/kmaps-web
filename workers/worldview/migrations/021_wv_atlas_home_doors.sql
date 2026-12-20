-- The Atlas home lost its way into the store (owner 2026-12-20: "arcs are no longer available", "I cannot view books
-- and all the sources", "not all the people are available"). The Atlas home showed rooms only; Arcs, the Library and
-- the Thinkers sat three taps deep, inside People & Library ▸ The store, and Arcs had no door at all.
-- The store's shelf is now marked `home`: GET /atlas/home serves its way items as the home's doors, each with how
-- much stands behind it. Arcs joins the store as its first door.
-- Applied by hand on 2026-12-20, like 017/018.
UPDATE wv_atlas SET meta_json = json_set(ifnull(meta_json, '{}'), '$.home', 1), updated_at = datetime('now')
 WHERE id = 'AT:people.store';

INSERT OR IGNORE INTO wv_atlas (id, parent_id, kind, title, title_ar, tagline, sort_order, way, status, updated_at)
VALUES ('AT:people.store.arcs', 'AT:people.store', 'way', 'Arcs', 'المسارات',
        'Guided reading routes — each stop in reading order', 0, 'arcs', 'live', datetime('now'));
