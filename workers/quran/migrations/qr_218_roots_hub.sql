-- Quran Roots (owner 2026-12-27: "hub to filter presentation of all Quranic roots · filter by surah · proper design:
-- root → the lemma · my hub for root films, stories, root drills"): the words the hub's two screens show.
-- The roots, lemmas, films and drill counts themselves are read live (see workers/quran/src/routes/roots-hub.ts).
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, sort) VALUES
('roots_hub', 'title', 'Quran Roots', 'جذور القرآن', 'Every root of the Qurʾān: its lemmas, its film and Shorts, its drills. Pick a sūra to see only its roots.', 'leaf', '#D8B657', 0),
('roots_hub', 'search', 'Find a root', 'ابحث عن جذر', NULL, 'magnifyingglass', NULL, 1),
('roots_hub', 'all_surahs', 'All sūras', 'كل السور', NULL, 'books.vertical', NULL, 2),
('roots_hub', 'surah', 'Sūra', 'السورة', NULL, 'book', NULL, 3),
('roots_hub', 'times', 'times', 'مرة', NULL, NULL, NULL, 4),
('roots_hub', 'ayat', 'āyāt', 'آيات', NULL, NULL, NULL, 5),
('roots_hub', 'roots', 'roots', 'جذور', NULL, NULL, NULL, 6),
('roots_hub', 'surahs', 'sūras', 'سور', NULL, NULL, NULL, 7),
('roots_hub', 'lemmas', 'lemmas', 'ألفاظ', NULL, NULL, NULL, 8),
('roots_hub', 'first', 'first in', 'أول ورود', NULL, NULL, NULL, 9),
('roots_hub', 'film', 'Film', 'فيلم', NULL, 'film', NULL, 10),
('roots_hub', 'short', 'Short', 'مقطع قصير', NULL, 'rectangle.portrait', NULL, 11),
('roots_hub', 'filter_all', 'All', 'الكل', NULL, 'square.grid.2x2', NULL, 20),
('roots_hub', 'filter_film', 'Films', 'أفلام', NULL, 'film', NULL, 21),
('roots_hub', 'filter_drills', 'Drills', 'تمارين', NULL, 'checklist', NULL, 22),
('roots_hub', 'filter_built', 'Synthesized', 'مُوَلَّف', NULL, 'sparkles', NULL, 23),
('roots_hub', 'sec_present', 'Presentation', 'العرض', NULL, 'doc.richtext', NULL, 30),
('roots_hub', 'sec_lemmas', 'Lemmas', 'الألفاظ', NULL, 'textformat', NULL, 31),
('roots_hub', 'sec_films', 'Films & Shorts', 'الأفلام', NULL, 'film', NULL, 32),
('roots_hub', 'sec_drills', 'Drills', 'التمارين', NULL, 'checklist', NULL, 33),
('roots_hub', 'open_present', 'The root, told in full', NULL, NULL, NULL, NULL, 40),
('roots_hub', 'no_film', 'No film planned yet', NULL, NULL, NULL, NULL, 41),
('roots_hub', 'no_drills', 'No drills authored yet', NULL, NULL, NULL, NULL, 42),
('roots_hub', 'drills_note', 'In the drill bank — practised from the sūra that introduces them', NULL, NULL, NULL, NULL, 43);
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, sort) VALUES
('roots_hub', 'order_quran', 'Sūra 1 → 114', 'بترتيب المصحف', NULL, NULL, NULL, 12),
('roots_hub', 'order_letter', 'A → Z', 'أبجدي', NULL, NULL, NULL, 13),
('roots_hub', 'group_new', 'New in this sūra', 'جديد في هذه السورة', NULL, NULL, NULL, 14),
('roots_hub', 'group_seen', 'Met in an earlier sūra', 'سبق في سورة قبلها', NULL, NULL, NULL, 15),
('roots_hub', 'filter_new', 'New here', 'جديد هنا', NULL, 'sparkle', NULL, 19),
('roots_hub', 'sec_lexicons', 'Lexicons', 'المعاجم', NULL, 'books.vertical', NULL, 29),
('roots_hub', 'sec_stories', 'Stories & Essays', 'القصص والمقالات', NULL, 'book.pages', NULL, 34),
('roots_hub', 'open_lexicons', 'The root in the classical dictionaries', NULL, NULL, NULL, NULL, 44),
('roots_hub', 'story', 'Story', 'قصة', NULL, NULL, NULL, 45),
('roots_hub', 'essay', 'Essay', 'مقالة', NULL, NULL, NULL, 46),
('roots_hub', 'no_story', 'No story or essay written yet', NULL, NULL, NULL, NULL, 47);
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, sort) VALUES
('roots_hub', 'start', 'Start', 'ابدأ', NULL, 'play.fill', NULL, 50),
('roots_hub', 'resume', 'Continue', 'تابع', NULL, 'play.fill', NULL, 51),
('roots_hub', 'library', 'Library', 'المكتبة', NULL, 'books.vertical', NULL, 52),
('roots_hub', 'path', 'The path', 'الطريق', 'Sūra by sūra, from al-Fātiḥa: each stop is the roots that sūra brings for the first time', 'point.topleft.down.to.point.bottomright.curvepath', NULL, 53),
('roots_hub', 'new_roots', 'new roots', 'جذور جديدة', NULL, NULL, NULL, 54);
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, sort) VALUES
('roots_hub', 'door_roots', 'Roots', 'الجذور', NULL, 'tree', NULL, 60),
('roots_hub', 'door_themes', 'Themes', 'الموضوعات', 'What the Qurʾān speaks about: mercy, knowledge, the Book, the Last Day', 'square.grid.2x2', NULL, 61),
('roots_hub', 'door_stories', 'Stories', 'القصص', 'One key word followed through the Qurʾān, step by step', 'book.pages', NULL, 62),
('roots_hub', 'domain_theology', 'God and belief', 'العقيدة', NULL, 'sparkles', NULL, 63),
('roots_hub', 'domain_ethics', 'How to live', 'الأخلاق', NULL, 'heart', NULL, 64),
('roots_hub', 'domain_eschatology', 'The Last Day', 'الآخرة', NULL, 'hourglass', NULL, 65),
('roots_hub', 'domain_textuality', 'The Book', 'الكتاب', NULL, 'book.closed', NULL, 66);
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, sort) VALUES
('roots_hub', 'cast_arham', 'Arham', 'أرحم', NULL, 'person', NULL, 70),
('roots_hub', 'cast_yusha', 'Yusha', 'يوشع', NULL, 'person', NULL, 71),
('roots_hub', 'cast_yusuf', 'Yusuf', 'يوسف', NULL, 'person', NULL, 72);
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, sort) VALUES
('roots_hub', 'sec_surah_stories', 'Stories', 'القصص', 'The family''s stories filmed for this sūra', 'book.pages', NULL, 80),
('roots_hub', 'sec_surah_terms', 'Key words', 'الكلمات المفتاحية', 'One word followed through the whole Qurʾān', 'key', NULL, 81),
('roots_hub', 'sec_surah_roots', 'New roots', 'جذور جديدة', 'The roots this sūra brings for the first time', 'tree', NULL, 82),
('roots_hub', 'sec_surah_films', 'Root films', 'أفلام الجذور', NULL, 'film', NULL, 83),
('roots_hub', 'sec_surah_drills', 'Drills', 'التمارين', 'In the drill bank, by root', 'checklist', NULL, 84),
('roots_hub', 'sec_surah_play', 'Activities', 'الأنشطة', 'Places that fill as each activity is made', 'gamecontroller', NULL, 85),
('roots_hub', 'play_build', 'Build the root', 'ابنِ الجذر', 'Three letters into three places, with look-alike letters mixed in — not made yet', 'square.grid.3x1.below.line.grid.1x2', NULL, 86),
('roots_hub', 'play_find', 'Find the root', 'اكتشف الجذر', 'Tap a word of the āyah and its root letters light up — not made yet', 'magnifyingglass', NULL, 87),
('roots_hub', 'play_sort', 'Sort the family', 'رتّب العائلة', 'Drop the sūra''s words of one root into their patterns — not made yet', 'tray.2', NULL, 88);
DELETE FROM qr_study_label WHERE scope = 'roots_hub' AND key = 'built';
