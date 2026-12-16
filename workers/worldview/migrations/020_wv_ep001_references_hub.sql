-- 020_wv_ep001_references_hub.sql — Do Zāwiya WV Episode 1's references as a hub (owner 2026-12-16: "a hub where
-- different resources live — docs, podcasts, videos like YouTube — only what is relevant to the episode").
--
-- No new tables. The hub (GET /wv/research/episode/:ref/references, lib/episode-references.ts) lists what is filed to
-- the episode: sources its pages point to (wv_note_relations target_type 'source'), its clips' sources, and sources
-- whose meta.episodes name it. Why each is here for this episode: the source's meta.uses[<episode>].
--   1. the books and texts the References page names become sources, filed from that page ('cites');
--   2. every source gets its line for this episode (meta.uses);
--   3. the References page opens the hub (meta.opens) instead of the reader; its full text stays one of "Our docs".

INSERT OR IGNORE INTO wv_sources (id, slug, title, source_type, source_domain, language, published_year, url, meta_json) VALUES
  ('src-quran', 'quran', 'The Qurʾān', 'scripture', 'general', 'ar', NULL, 'https://quran.com',
   '{"role": "scripture", "literature": "primary"}'),
  ('src-bible', 'bible', 'The Bible', 'scripture', 'general', 'en', NULL, NULL,
   '{"creator": "Hebrew Bible and New Testament", "role": "scripture", "literature": "primary"}'),
  ('src-nietzsche-gay-science', 'nietzsche-gay-science', 'The Gay Science', 'book', 'general', 'de', 1882, NULL,
   '{"creator": "Friedrich Nietzsche", "role": "author", "literature": "primary"}'),
  ('src-harari-homo-deus', 'harari-homo-deus', 'Homo Deus', 'book', 'general', 'en', 2016, NULL,
   '{"creator": "Yuval Noah Harari", "role": "author", "literature": "secondary"}'),
  ('src-kingsnorth-against-the-machine', 'kingsnorth-against-the-machine', 'Against the Machine', 'book', 'general', 'en', 2025, NULL,
   '{"creator": "Paul Kingsnorth", "role": "author", "literature": "secondary"}');

INSERT OR IGNORE INTO wv_note_relations (id, note_id, target_type, target_id, relation_role) VALUES
  ('rel-dz-wv-001-res-quran', 'wv-page:dz-wv:001:resources', 'source', 'src-quran', 'cites'),
  ('rel-dz-wv-001-res-bible', 'wv-page:dz-wv:001:resources', 'source', 'src-bible', 'cites'),
  ('rel-dz-wv-001-res-gay-science', 'wv-page:dz-wv:001:resources', 'source', 'src-nietzsche-gay-science', 'cites'),
  ('rel-dz-wv-001-res-homo-deus', 'wv-page:dz-wv:001:resources', 'source', 'src-harari-homo-deus', 'cites'),
  ('rel-dz-wv-001-res-against-machine', 'wv-page:dz-wv:001:resources', 'source', 'src-kingsnorth-against-the-machine', 'cites');

UPDATE wv_sources SET meta_json = json_set(COALESCE(meta_json, '{}'), '$.uses."EP:dz-wv:001"', CASE id
  WHEN 'src-quran' THEN 'Ibrāhīm a ḥanīf (3:67; 16:120) · "we found our fathers on a way" (43:23) · Adam''s story line by line (2:30–37; 7:12–23; 20:117–122) · Flows 5, 7, 8, 10'
  WHEN 'src-bible' THEN 'Genesis 2–3: the trees, the serpent, blame passed down · Romans 5:12 · 1 Timothy 2:12–14 · Matthew 7:16 · Flows 6, 10'
  WHEN 'src-nietzsche-gay-science' THEN '§125 "God is dead": must we become gods ourselves? · Flow 9'
  WHEN 'src-harari-homo-deus' THEN 'Immortality, happiness, god-like humans as the next human projects · Flow 9'
  WHEN 'src-kingsnorth-against-the-machine' THEN 'AI read through the Fall and Babel · Flow 9'
  WHEN 'src-friedman-_A7pFcnHVoo' THEN 'A Jewish reading: no sin but a mission · Flow 4, Critique · clips 1A–1D'
  WHEN 'src-friedman-KpVv09iy66g' THEN 'Eve the hero, the "sin" a mission · Flow 4, Critique · clips 2A–2C'
  WHEN 'src-friedman-xHavy__Lw0M' THEN 'Satan and the serpent in his reading · Flow 4, Critique · clips 3A–3C'
  WHEN 'src-kingsnorth-o3klxw1mNV8' THEN 'Staying human in an AI world, through the Fall and Babel · Flow 9 · clips 4A–4C'
  END), updated_at = datetime('now')
 WHERE id IN ('src-quran', 'src-bible', 'src-nietzsche-gay-science', 'src-harari-homo-deus', 'src-kingsnorth-against-the-machine',
              'src-friedman-_A7pFcnHVoo', 'src-friedman-KpVv09iy66g', 'src-friedman-xHavy__Lw0M', 'src-kingsnorth-o3klxw1mNV8');

UPDATE wv_notes SET meta_json = json_set(COALESCE(meta_json, '{}'), '$.opens', 'com.kmaps.app://research/references?episode=EP:dz-wv:001')
 WHERE id = 'wv-page:dz-wv:001:resources';
