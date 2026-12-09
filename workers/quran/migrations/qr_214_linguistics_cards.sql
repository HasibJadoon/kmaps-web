-- Owner 2026-12-10: the Linguistics screen's cards come from here, not the app.
-- Expression, Grammar and Balāgha moved here from the sūra doc space (they are layers, not notes).
-- extra.open: near_synonyms | morphology | expressions | layer (with extra.layer) | none (not built yet)
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, extra_json, sort) VALUES
  ('linguistics_card','near_synonyms','Near Synonyms','المترادفات','Word families and their nuance','rectangle.3.group','#C8A46A','{"open":"near_synonyms"}',1),
  ('linguistics_card','morphology','Morphology','الصرف','Each āyah word by word, with its forms','function','#8A88B4','{"open":"morphology"}',2),
  ('linguistics_card','expression','Expression','التعبير','The sūra''s set phrases and idioms','text.quote','#B48AC8','{"open":"expressions"}',3),
  ('linguistics_card','grammar','Grammar','النحو','Iʿrāb: roles, disputed words, constructions','list.bullet.indent','#6A9AD9','{"open":"layer","layer":"nahw"}',4),
  ('linguistics_card','balagha','Balāgha','البلاغة','Rhetoric: the devices and where they fall','sparkles','#D9A0B4','{"open":"layer","layer":"balagha"}',5),
  ('linguistics_card','tarjama','Tarjama','الترجمة','Translation','character.book.closed','#7EAAB0','{"open":"none"}',6),
  ('linguistics_card','tafsir','Tafsīr','التفسير','Exegesis','book.pages','#D98B6A','{"open":"none"}',7),
  ('source_name','kmaps_passage_study','K-Maps passage study',NULL,NULL,NULL,NULL,NULL,0),
  ('source_name','mir_verbal_idioms','Mustansir Mir, Verbal Idioms of the Qurʾān',NULL,NULL,NULL,NULL,NULL,0),
  ('source_name','kmaps_tadiya','K-Maps verb frames (taʿdiya)',NULL,NULL,NULL,NULL,NULL,0),
  ('source_name','adima_dirasat','ʿUḍayma, Dirāsāt li-uslūb al-Qurʾān',NULL,NULL,NULL,NULL,NULL,0);
