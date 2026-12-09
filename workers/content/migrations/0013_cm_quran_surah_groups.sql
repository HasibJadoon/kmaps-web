-- A sūra's doc space, grouped (owner 2026-12-10: "All notes organize properly, group under cards"). The groups of the
-- quran shelf, in order: notes join one by meta_json.category, meta_json.kind or a tag; documents by doc_type
-- (GET /cm/docspace/surah-groups). 'vocabulary' already exists (the key-term questions) and keeps its title.
INSERT OR REPLACE INTO cm_note_group (domain_key, group_key, title, title_ar, icon, accent, sort_order) VALUES
  ('quran', 'reading',       'My reading notes', 'ملاحظات القراءة', 'note.text',              '#E8C060', 1),
  ('quran', 'tafsir_study',  'Tafsīr studies',   'دراسة التفاسير',  'books.vertical',         '#D98B6A', 2),
  ('quran', 'episode_seeds', 'Episode seeds',    'بذور الحلقة',     'leaf',                   '#9DB89A', 4),
  ('quran', 'episode',       'Episodes',         'الحلقات',         'play.rectangle',         '#7EAAB0', 10),
  ('quran', 'script',        'Film scripts',     'نصوص الأفلام',    'film',                   '#B49AA6', 11),
  ('quran', 'reference',     'References',       'المراجع',         'books.vertical.fill',    '#C8A46A', 12),
  ('quran', 'teaching_note', 'Teaching notes',   'ملاحظات التدريس', 'graduationcap',          '#E8C96A', 13),
  ('quran', 'study',         'Studies',          'الدراسات',        'magnifyingglass',        '#4BA8A4', 14),
  ('quran', 'deck',          'Slide decks',      'الشرائح',         'rectangle.stack',        '#C8643F', 15),
  ('quran', 'artifact',      'Pictures & charts','الرسوم',          'square.grid.2x2',        '#D9BC8C', 16);
