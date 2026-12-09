-- A Tafsīr card in Apps → Practice too (owner 2026-12-10), opening the tafsīr practice; the Tafsīr room stays.
INSERT OR REPLACE INTO core_app_label (scope, key, parent, label, label_ar, detail, icon, color, extra_json, sort) VALUES
  ('door', 'practice.tafsir', 'practice', 'Tafsīr', 'التَّفْسِير', 'The commentary''s own skills, apart from the Qurʾān',
   'character.book.closed.fill', '#C9A24B', '{"module":"QR"}', 3);
