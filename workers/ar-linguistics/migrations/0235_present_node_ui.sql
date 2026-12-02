-- Presentation nodes carry their UI as structured JSON, and every constant a page shows is data (owner, 2026-12-02:
-- "worker does nothing — formatting managed by data; links with base URI and link; JSON column for formatted UI data;
-- all labels JSON").
ALTER TABLE ar_ling_present_node ADD COLUMN ui_json TEXT CHECK (ui_json IS NULL OR json_valid(ui_json));   -- {"type":…,"data":{…}}

-- The pages' constants, one row each: link bases (a link is {base, path}) and the labels that are not GT terms.
CREATE TABLE IF NOT EXISTS ar_ling_reg_present_key (
  key        TEXT PRIMARY KEY,                       -- link:app · label:quran_count …
  kind       TEXT NOT NULL CHECK (kind IN ('link_base', 'label')),
  value_json TEXT NOT NULL CHECK (json_valid(value_json)),   -- link_base: {"uri":…} · label: {"en":…,"ar":…,"ur":…}
  note       TEXT
);
INSERT OR REPLACE INTO ar_ling_reg_present_key (key, kind, value_json, note) VALUES
 ('link:app', 'link_base', '{"uri":"com.kmaps.app://"}', 'the app''s own pages'),
 ('link:api', 'link_base', '{"uri":"https://backend.k-maps.com/api/"}', 'the gateway (pictures, audio)'),
 ('label:legend_verb', 'label', '{"en":"verb","ar":"فعل","ur":"فعل"}', 'ṣarf chart legend'),
 ('label:legend_noun', 'label', '{"en":"noun","ar":"اسم","ur":"اسم"}', 'ṣarf chart legend'),
 ('label:legend_absent', 'label', '{"en":"not in the Qurʾān","ar":"لم يرد في القرآن","ur":"قرآن میں نہیں"}', 'ṣarf chart legend'),
 ('label:in_quran', 'label', '{"en":"in the Qurʾān","ar":"في القرآن","ur":"قرآن میں"}', 'counts, usage'),
 ('label:times', 'label', '{"en":"times","ar":"مرة","ur":"بار"}', 'a count'),
 ('label:use', 'label', '{"en":"use","ar":"الاستعمال","ur":"استعمال"}', 'prepositions table'),
 ('label:meaning', 'label', '{"en":"meaning","ar":"المعنى","ur":"معنی"}', 'prepositions table'),
 ('label:root', 'label', '{"en":"root","ar":"الجذر","ur":"مادہ"}', 'head pill'),
 ('label:whole_entry', 'label', '{"en":"the whole entry","ar":"المادة كاملة","ur":"پورا اندراج"}', 'a dictionary door');
