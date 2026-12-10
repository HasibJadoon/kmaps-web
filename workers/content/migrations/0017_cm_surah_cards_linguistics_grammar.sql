-- Owner 2026-12-10: Linguistics and Grammar as sūra doc-space cards, after Root.
-- Cards only; they show "Empty" until a note of these kinds is written.
UPDATE cm_note_group SET sort_order = sort_order + 2 WHERE domain_key = 'quran_surah' AND group_key IN ('translation','explanation','questions','tafsir');
INSERT OR REPLACE INTO cm_note_group (domain_key, group_key, title, title_ar, icon, accent, sort_order, members_json) VALUES
  ('quran_surah','linguistics','Linguistics','اللسانيات','key','#A98ED0',3,'["linguistics","ling","morphology","nearsyn","near_synonyms"]'),
  ('quran_surah','grammar','Grammar','النحو','list.bullet.indent','#6A9AD9',4,'["grammar","nahw","irab","ss","sentence_structure"]');
