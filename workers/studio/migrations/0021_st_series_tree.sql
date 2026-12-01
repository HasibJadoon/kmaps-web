-- 0021 · The series tree and shared channels (owner, 2026-12-01).
--
-- 1. A domain's series stand in a TREE of groups: a group holds groups and series, and a series can hang on any
--    node — straight under the domain (group_ref NULL, the main level), a group, or a sub-group
--    (Arabic → Linguistics → Balāgha). Adding a series anywhere is one row. The worker prunes empty branches,
--    so a group shows only once something in it has an episode ("only show when filled").
-- 2. A series is the content; a channel is who records it. An episode may name its own channel (show_ref), so
--    Burhan (Arham) and Do Zāwiya (Hasib + Ali) can take the same series' data. NULL = the series' channel.
--
-- Re-runnable: CREATE IF NOT EXISTS, INSERT OR IGNORE, UPDATE by key. The ALTERs are guarded by the runner
-- (applied once; a second run reports "duplicate column" and is harmless to skip).

CREATE TABLE IF NOT EXISTS st_series_group (
  id          TEXT PRIMARY KEY,                 -- GRP:QR:suras · GRP:AR:balagha …
  domain_key  TEXT NOT NULL REFERENCES st_domain(key),
  parent_ref  TEXT REFERENCES st_series_group(id),   -- NULL = a top group of its domain
  label_key   TEXT NOT NULL,                    -- st_label key (sgroup.…)
  seq         INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_st_series_group_parent ON st_series_group(domain_key, parent_ref, seq);

ALTER TABLE st_series ADD COLUMN group_ref TEXT REFERENCES st_series_group(id);
ALTER TABLE st_episode ADD COLUMN show_ref TEXT REFERENCES st_show(id);

INSERT OR IGNORE INTO st_series_group (id, domain_key, parent_ref, label_key, seq) VALUES
  ('GRP:QR:suras',       'QR', NULL,                 'sgroup.QR.suras',       1),
  ('GRP:QR:tafsir',      'QR', NULL,                 'sgroup.QR.tafsir',      2),
  ('GRP:QR:roots',       'QR', NULL,                 'sgroup.QR.roots',       3),
  ('GRP:AR:linguistics', 'AR', NULL,                 'sgroup.AR.linguistics', 1),
  ('GRP:AR:balagha',     'AR', 'GRP:AR:linguistics', 'sgroup.AR.balagha',     1),
  ('GRP:AR:grammar',     'AR', 'GRP:AR:linguistics', 'sgroup.AR.grammar',     2),
  ('GRP:AR:sarf',        'AR', 'GRP:AR:linguistics', 'sgroup.AR.sarf',        3),
  ('GRP:AR:reactions',   'AR', NULL,                 'sgroup.AR.reactions',   2),
  ('GRP:WV:bible',       'WV', NULL,                 'sgroup.WV.bible',       1);

INSERT INTO st_label (key, locale, text) VALUES
  ('sgroup.QR.suras',       'en', 'Sūra series'),
  ('sgroup.QR.tafsir',      'en', 'Tafsīr reading'),
  ('sgroup.QR.roots',       'en', 'Roots film'),
  ('sgroup.AR.linguistics', 'en', 'Linguistics'),
  ('sgroup.AR.balagha',     'en', 'Balāgha'),
  ('sgroup.AR.grammar',     'en', 'Grammar'),
  ('sgroup.AR.sarf',        'en', 'Ṣarf'),
  ('sgroup.AR.reactions',   'en', 'Reactions'),
  ('sgroup.WV.bible',       'en', 'Bible'),
  ('series.bh-films',       'en', 'Ink films'),
  ('series.bh-films.sub',   'en', 'Passage by Passage — one film per passage'),
  ('series.bh-qu',          'en', 'Understanding 1–114'),
  ('series.bh-qu.sub',      'en', 'Running analysis — with Arham, from al-Fātiḥa'),
  ('series.bh-roots',       'en', 'Roots film'),
  ('channel.all',           'en', 'All channels')
ON CONFLICT(key, locale) DO UPDATE SET text = excluded.text;

UPDATE st_series SET group_ref = 'GRP:QR:suras'     WHERE id IN ('SER:bh-films', 'SER:bh-qu');
UPDATE st_series SET group_ref = 'GRP:QR:tafsir'    WHERE id IN ('SER:bh-ita', 'SER:dz-qr');
UPDATE st_series SET group_ref = 'GRP:QR:roots'     WHERE id = 'SER:bh-roots';
UPDATE st_series SET group_ref = 'GRP:AR:reactions' WHERE id = 'SER:ar-react';
UPDATE st_series SET group_ref = 'GRP:WV:bible'     WHERE id = 'SER:dz-wv';

-- the owner's order inside Sūra series: Ink films, then Understanding 1–114
UPDATE st_series SET seq = 4 WHERE id = 'SER:bh-films';
UPDATE st_series SET seq = 5 WHERE id = 'SER:bh-qu';

-- the owner's domain order: Qurʾān, Arabic, Worldview; a root's study doc is filed as 'study'
UPDATE st_domain SET seq = 1 WHERE key = 'QR';
UPDATE st_domain SET seq = 2 WHERE key = 'AR';
UPDATE st_domain SET seq = 3 WHERE key = 'WV';
INSERT INTO st_label (key, locale, text) VALUES ('group.study', 'en', 'Root study') ON CONFLICT(key, locale) DO UPDATE SET text = excluded.text;
