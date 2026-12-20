-- 024_wv_atlas_no_home_doors.sql — the store stays in its room only (owner 2026-12-20: "Duplicate people and
-- libraries"). 021 marked AT:people.store home=1, which put its ways (Arcs · Library · Thinkers · Podcasts) on the
-- Atlas home as doors under the rooms — the same doors People & Library ▸ The store already opens. The mark goes;
-- the Arcs way 021 added to the store stays, so arcs remain one room and one shelf away.
UPDATE wv_atlas SET meta_json = json_remove(meta_json, '$.home'), updated_at = datetime('now')
 WHERE id = 'AT:people.store';
