-- Owner 2026-12-10: three more sūra doc-space cards — Expression, Grammar, Balāgha.
-- Cards only: no notes are created; they show "Empty" until something is written for them.
UPDATE cm_note_group SET sort_order = sort_order + 3 WHERE domain_key = 'quran_surah' AND group_key IN ('translation','explanation','questions','tafsir');
INSERT OR REPLACE INTO cm_note_group (domain_key, group_key, title, title_ar, icon, accent, sort_order, members_json) VALUES
  ('quran_surah','expression','Expression','التعبير','text.quote','#B48AC8',3,'["expression","expressions","idiom"]'),
  ('quran_surah','grammar','Grammar','النحو','list.bullet.indent','#6A9AD9',4,'["grammar","nahw","irab","ss"]'),
  ('quran_surah','balagha','Balāgha','البلاغة','sparkles','#D9A0B4',5,'["balagha","rhetoric"]');
