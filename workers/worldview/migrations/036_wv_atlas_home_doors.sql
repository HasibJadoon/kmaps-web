-- 036: The store goes (owner 2026-12-20: "Remove the store and bring thinkers and podcasts & videos outside"). The
-- home now holds four doors: Arcs · Library · Thinkers · Podcasts & videos — the last opening the Library's watched and
-- heard works (way 'media': GET /library?set=media).
UPDATE wv_atlas SET parent_id = 'AT:home', sort_order = 2, updated_at = datetime('now') WHERE id = 'AT:people.store.people';
UPDATE wv_atlas SET parent_id = 'AT:home', sort_order = 3, way = 'media', title = 'Podcasts & videos',
       title_ar = 'البودكاست والفيديو', tagline = 'Every talk, lecture and conversation — each with its script',
       updated_at = datetime('now') WHERE id = 'AT:people.store.podcasts';
DELETE FROM wv_atlas WHERE id = 'AT:people.store' AND NOT EXISTS (SELECT 1 FROM wv_atlas WHERE parent_id = 'AT:people.store');
UPDATE wv_renderer_presets SET config_json = json_set(config_json, '$.labels.media_title', 'Podcasts & videos')
 WHERE id = 'WVUI:library';
