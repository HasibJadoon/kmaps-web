-- Tafsīr its own Apps room (owner 2026-12-10: "Tafsīr outside the Qurʾān, under Tafsīr"): the commentaries, the tafsīr
-- path and the tafsīr practice; the Path and Practice rooms lose their Tafsīr doors.
UPDATE core_app_label SET sort = sort + 1 WHERE scope = 'room' AND sort >= 4 AND key <> 'tafsir';
INSERT OR REPLACE INTO core_app_label (scope, key, parent, label, label_ar, detail, icon, color, extra_json, sort) VALUES
  ('room', 'tafsir', NULL, 'Tafsīr', 'التَّفْسِير', 'The commentaries — read, follow the path, practise', 'character.book.closed', '#C9A24B', NULL, 4),
  ('door', 'tafsir.read', 'tafsir', 'The commentaries', 'التَّفَاسِير', 'Eight commentaries, āyah by āyah, read and heard', 'books.vertical.fill', '#C9A24B', '{"module":"QR"}', 1),
  ('door', 'tafsir.path', 'tafsir', 'Path', 'المَسَار', 'Choose a sūra, then a passage: the commentary''s drill path', 'point.topleft.down.to.point.bottomright.curvepath', '#C9A24B', '{"module":"QR"}', 2),
  ('door', 'tafsir.practice', 'tafsir', 'Practice', 'تَمَرَّنْ', 'The commentary''s own skills', 'target', '#C9A24B', '{"module":"QR"}', 3);
DELETE FROM core_app_label WHERE scope = 'door' AND key IN ('path.tafsir', 'practice.tafsir');
