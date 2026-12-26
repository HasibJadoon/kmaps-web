-- The hub's cast with their portraits (media storage, cast/<id>.jpg) and Nanoo as the host who speaks on the home.
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, sort, extra_json) VALUES
('roots_hub', 'cast_nana', 'Nanoo', 'نَانُو', 'Come, let us open the word box.', 'person', NULL, 69, '{"picture":"/api/ar/audio/cast/nana.jpg","host":true}'),
('roots_hub', 'cast_arham', 'Arham', 'أَرْحَم', NULL, 'person', NULL, 70, '{"picture":"/api/ar/audio/cast/arham.jpg"}'),
('roots_hub', 'cast_yusha', 'Yusha', 'يُوشَع', NULL, 'person', NULL, 71, '{"picture":"/api/ar/audio/cast/yusha.jpg"}'),
('roots_hub', 'cast_yusuf', 'Yusuf', 'يُوسُف', NULL, 'person', NULL, 72, '{"picture":"/api/ar/audio/cast/yusuf.jpg"}');

-- The Library's round tabs, in two groups: by kind, and by subject with the cast member who keeps it.
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, sort, extra_json) VALUES
('roots_hub', 'lib_family', 'Stories',   'القِصَص',        'The family''s stories, filmed sūra by sūra', 'book.pages',     '#E07A5F', 80, '{"group":"kind","path":"door/family"}'),
('roots_hub', 'lib_films',  'Films',     'الأَفلَام',       'One film for each root',                     'play.rectangle', '#5DA9E9', 81, '{"group":"kind","path":"door/films"}'),
('roots_hub', 'lib_words',  'Word box',  'صُندُوق الكَلِمَات', 'One word followed through the whole Qurʾān', 'shippingbox',    '#D8B657', 82, '{"group":"kind","path":"door/stories"}'),
('roots_hub', 'lib_drills', 'Drills',    'التَّمَارِين',     'Practice for each root',                     'checklist',      '#81B29A', 83, '{"group":"kind","path":"door/drills"}'),
('roots_hub', 'lib_roots',  'Roots',     'الجُذُور',        'Every root, sūra 1 to 114',                  'tree',           '#D8B657', 84, '{"group":"subject","path":"roots","keeper":"arham"}'),
('roots_hub', 'lib_themes', 'Themes',    'المَوضُوعَات',    'Mercy, knowledge, justice and the rest',     'square.grid.2x2','#B388EB', 85, '{"group":"subject","path":"door/themes","keeper":"yusha"}'),
('roots_hub', 'lib_sarf',   'Families',  'الصَّرف',         'How one root grows into many words',         'leaf',           '#4FB3A9', 86, '{"group":"subject","path":"roots?filter=built","keeper":"yusuf"}');
