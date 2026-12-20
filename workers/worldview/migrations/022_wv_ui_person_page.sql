-- 022_wv_ui_person_page.sql — the words of the person page (one page: who they were, then every work as a card),
-- and the Thinkers line now that they stand on shelves (by century, by domain) rather than in one list.

INSERT OR REPLACE INTO wv_renderer_presets (id, slug, title, renderer_type, config_json, description) VALUES
  ('WVUI:person', 'ui.person', 'person', 'screen',
   '{"labels": {"works_caps": "WORKS", "works_held": "{n} in the library · the rest named", "works_held_one": "1 in the library · the rest named", "no_works": "No works recorded yet.", "held": "IN THE LIBRARY", "not_held": "NOT IN THE LIBRARY", "more_title": "Fragments, videos & readings", "more_line": "What the reader keeps beyond the life"}}',
   'Worldview screen words');

UPDATE wv_renderer_presets
   SET config_json = json_set(config_json, '$.labels.thinkers_line', '{n} people on file')
 WHERE id = 'WVUI:atlas';

-- the tiles that replaced the one "Fragments, videos & readings" door: every video, fragment, reading, Research note
UPDATE wv_renderer_presets
   SET config_json = json_set(config_json, '$.labels.extras_caps', 'VIDEOS, FRAGMENTS & READINGS',
                                           '$.labels.extras_line', 'Each one on its own — open it where it lives')
 WHERE id = 'WVUI:person';
