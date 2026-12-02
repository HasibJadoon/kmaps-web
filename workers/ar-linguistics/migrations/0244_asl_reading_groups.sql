-- Each book's first meaning, grouped by the reading it gives (owner, 2026-12-02: "only unique — use infographics"):
-- books that say the same thing in other words ("to write it", "to write a thing", "he wrote it") share one reading,
-- shown once with its books. Two columns on the aṣl rows (no new table); filled per root as the root is presented.
ALTER TABLE ar_ling_root_asl ADD COLUMN reading_en TEXT;
ALTER TABLE ar_ling_root_asl ADD COLUMN reading_ar TEXT;

UPDATE ar_ling_root_asl SET reading_en = 'joining one thing to another', reading_ar = 'ضمّ الشيء إلى الشيء'
 WHERE root_norm = 'كتب' AND status = 'active' AND source_slug IN ('khalil_kitab_ayn','ibn_durayd_jamharat_lugha','azhari_tahdhib_lugha','maqayis_lugha','raghib_mufradat');
UPDATE ar_ling_root_asl SET reading_en = 'writing', reading_ar = 'الخطّ والكتابة'
 WHERE root_norm = 'كتب' AND status = 'active' AND source_slug IN ('jawhari_sihah','ibn_sidah_muhkam','zamakhshari_asas_balagha','ibn_manzur_lisan_arab','fayyumi_misbah_munir','qamus_muhit','zabidi_taj_arus','lane_lexicon');

UPDATE ar_ling_root_asl SET reading_en = 'rising, being high', reading_ar = 'العلوّ والارتفاع'
 WHERE root_norm = 'سمو' AND status = 'active' AND source_slug IN ('khalil_kitab_ayn','maqayis_lugha','ibn_manzur_lisan_arab','fayyumi_misbah_munir','qamus_muhit','zabidi_taj_arus','lane_lexicon');
UPDATE ar_ling_root_asl SET reading_en = 'what is above you: the sky, the top', reading_ar = 'كلّ ما علاك'
 WHERE root_norm = 'سمو' AND status = 'active' AND source_slug IN ('jawhari_sihah','raghib_mufradat');
