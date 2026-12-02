-- كتب Forms VIII (اكْتَتَبَ) and III (كَاتَبَ): the whole ṣarf ṣaghīr, so the word pages draw the chart (owner, 2026-12-03:
-- "اكتتب — check its data, audit الصرف fully"). Before: past · present · maṣdar only, full_table false → no chart at all.
-- VIII: مُكْتَتِبٌ and مُكْتَتَبٌ are named by al-Zabīdī (تاج العروس, كتب: «فَهُوَ مُكْتَتِبٌ ومُكْتَتَبٌ عَلَيْهِ»); the rest is
-- the regular افتعال paradigm of a sound root. What the form adds: الطلب — the books gloss اكْتَتَبَه as اسْتَمْلاه /
-- اسْتَكْتَبَه (المحكم، القاموس، اللسان، التاج), and 25:5 «اكْتَتَبَها» as «اسْتَكْتَبَها» (اللسان، التاج).
UPDATE ar_ling_root_form_paradigm SET paradigm_json = json_set(paradigm_json,
  '$.meaning', 'to write it out for oneself; to have it written or dictated for oneself',
  '$.active_participle', 'مُكْتَتِبٌ', '$.active_participle_gt', 'GT:derivation_type:active_participle',
  '$.passive_past', 'اكْتُتِبَ', '$.passive_present', 'يُكْتَتَبُ', '$.passive_participle', 'مُكْتَتَبٌ',
  '$.imperative', 'اكْتَتِبْ', '$.prohibition', 'لَا تَكْتَتِبْ',
  '$.maani_gt', 'GT:sigha_maani:talab',
  '$.note', 'In 25:5 the books read it two ways: he wrote them out for himself (الجوهري، الزمخشري: «اكتتبه لنفسه: انتسخه»), or he had them written or dictated for him (ابن سيده، ابن منظور، الزبيدي: «اسْتَكْتَبَها»). الراغب: he made them up («يختلقها ويفتعلها»).',
  '$.full_table', json('true'))
WHERE id = 'PAR:كتب:VIII';

-- III: مُكَاتَبٌ is the classical name of the slave in the contract (كاتب عبده — الأساس); the rest is the regular مفاعلة paradigm.
UPDATE ar_ling_root_form_paradigm SET paradigm_json = json_set(paradigm_json,
  '$.active_participle', 'مُكَاتِبٌ', '$.active_participle_gt', 'GT:derivation_type:active_participle',
  '$.passive_past', 'كُوتِبَ', '$.passive_present', 'يُكَاتَبُ', '$.passive_participle', 'مُكَاتَبٌ',
  '$.imperative', 'كَاتِبْ', '$.prohibition', 'لَا تُكَاتِبْ',
  '$.full_table', json('true'))
WHERE id = 'PAR:كتب:III';

-- the 20-GOV row for VIII: plain meaning and its books (was "qac; not an idiom in Mir")
UPDATE ar_ling_root_lemma_tadiya SET meaning_en = 'to write it out for oneself, or have it written for oneself',
  meaning_ar = 'كَتَبَه لنفسه؛ أو اسْتَكْتَبَه واسْتَمْلاه',
  source_ref = 'jawhari_sihah; ibn_sidah_muhkam; zamakhshari_asas_balagha; ibn_manzur_lisan_arab; qamus_muhit; zabidi_taj_arus'
WHERE id = 'VG:كتب:VIII';
