-- Every drill belongs to a concept (owner 2026-12-10: "all these drills actually belong to a concept — Root, Word,
-- Grammar"): each skill carries a TYPE (the concept it fills) and a MODE (listen or read). The listening and reading
-- skills come back, each under its concept; the Drill page groups by type.
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, sort) VALUES
  ('concept_type', 'root',       'Root',        'الجَذْر',      'The root, its senses and its story',            'leaf',               '#81B29A', 1),
  ('concept_type', 'word',       'Word',        'الكَلِمَة',     'Words, their forms and their meanings',          'textformat',         '#9BC53D', 2),
  ('concept_type', 'expression', 'Expression',  'التَّعْبِير',    'Phrases and verbal idioms',                      'text.quote',         '#B388EB', 3),
  ('concept_type', 'verse',      'Verse',       'الآيَة',       'The āyah whole — its words, order and meaning',  'text.alignright',    '#E07A5F', 4),
  ('concept_type', 'grammar',    'Grammar',     'النَّحْو',      'Iʿrāb, sentence parts and the grammar terms',    'square.stack.3d.up', '#5DA9E9', 5),
  ('concept_type', 'balagha',    'Balāgha',     'البَلَاغَة',    'The devices of eloquence',                       'sparkles',           '#C77DFF', 6),
  ('concept_type', 'sura',       'Sūra',        'السُّورَة',     'How a sūra is built and grouped',                'circle.hexagongrid', '#F2CC8F', 7),
  ('concept_type', 'commentary', 'Commentary',  'التَّفْسِير',    'What the commentators say',                      'character.book.closed', '#C9A24B', 8),
  ('drill_mode',   'listen',     'Listen',      'اسْتَمِعْ',     NULL, 'ear',      NULL, 1),
  ('drill_mode',   'read',       'Read',        'اقْرَأْ',       NULL, 'book',     NULL, 2);
UPDATE qr_study_label SET extra_json = json_remove(json_set(COALESCE(extra_json, '{}'), '$.concept',
  CASE
    WHEN key IN ('arc','meaning_arc','lexicon') THEN 'root'
    WHEN key IN ('vocab','sarf','keyterm','nearsyn','fill','hear','mark','pairs') THEN 'word'
    WHEN key IN ('idiom','expression') THEN 'expression'
    WHEN key IN ('order','shadow','questions') THEN 'verse'
    WHEN key IN ('irab','grammar','ss','irabbooks','reading') OR key LIKE 'gt\_%' ESCAPE '\' THEN 'grammar'
    WHEN key = 'balagha' THEN 'balagha'
    WHEN key IN ('structure','groups') THEN 'sura'
    WHEN key LIKE 'tafsir%' THEN 'commentary'
  END,
  '$.mode', CASE WHEN key IN ('fill','mark','order','hear','shadow','irab','tafsir_listen','tafsir_hear') THEN 'listen' ELSE 'read' END),
  '$.conceptual')
 WHERE scope = 'skill';
