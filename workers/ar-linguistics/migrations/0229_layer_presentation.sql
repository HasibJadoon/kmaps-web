-- How each root layer is PRESENTED on the root page (owner, 2026-12-02: "all from data directly … fully dynamic … choose
-- the best for the long term"). The registry already names every layer; these columns say where it stands on the root
-- page (one of six parts), in what shape it is drawn, under what heading, and in what order. A new layer shows on every
-- root page by setting its row here — no code change. GET /al/root/present/:root serves a root's filled layers by them.
ALTER TABLE ar_ling_reg_sub_layer ADD COLUMN present_part TEXT;      -- top · I · II · III · IV · V · VI (NULL = not shown)
ALTER TABLE ar_ling_reg_sub_layer ADD COLUMN present_shape TEXT;     -- lede · timeline · steps · chevrons · petals · badges · table · tiles · compare · quotes
ALTER TABLE ar_ling_reg_sub_layer ADD COLUMN present_title_en TEXT;
ALTER TABLE ar_ling_reg_sub_layer ADD COLUMN present_title_ar TEXT;
ALTER TABLE ar_ling_reg_sub_layer ADD COLUMN present_icon TEXT;      -- an SF Symbol
ALTER TABLE ar_ling_reg_sub_layer ADD COLUMN present_order INTEGER;

UPDATE ar_ling_reg_sub_layer SET present_part = 'top', present_shape = 'lede',     present_title_en = 'The root in one line',          present_title_ar = 'دنا الجذر',        present_icon = 'sparkle',                 present_order = 10  WHERE sub_code = '10-DNA';
UPDATE ar_ling_reg_sub_layer SET present_part = 'I',   present_shape = 'timeline', present_title_en = 'Its first meaning, book by book', present_title_ar = 'الأصل عند اللغويين', present_icon = 'lightbulb',              present_order = 20  WHERE sub_code = '12-ASL';
UPDATE ar_ling_reg_sub_layer SET present_part = 'II',  present_shape = 'steps',    present_title_en = 'How the meaning grew',            present_title_ar = 'تطوّر المعنى',      present_icon = 'stairs',                 present_order = 30  WHERE sub_code = '16-TAT';
UPDATE ar_ling_reg_sub_layer SET present_part = 'II',  present_shape = 'chevrons', present_title_en = 'Paths of meaning',                present_title_ar = 'أقواس المعنى',      present_icon = 'arrow.right.circle',     present_order = 31  WHERE sub_code = '17-ARC';
UPDATE ar_ling_reg_sub_layer SET present_part = 'II',  present_shape = 'petals',   present_title_en = 'Directions of meaning',           present_title_ar = 'محاور المعنى',      present_icon = 'arrow.up.and.down.and.arrow.left.and.right', present_order = 32 WHERE sub_code = '15-AXIS';
UPDATE ar_ling_reg_sub_layer SET present_part = 'II',  present_shape = 'badges',   present_title_en = 'Its word-families',               present_title_ar = 'الحقول الدلالية',   present_icon = 'square.on.circle',       present_order = 33  WHERE sub_code = '32-FIELD';
UPDATE ar_ling_reg_sub_layer SET present_part = 'III', present_shape = 'table',    present_title_en = 'Each word: its pattern and class', present_title_ar = 'أوزان الألفاظ',    present_icon = 'textformat.abc',         present_order = 40  WHERE sub_code = '200-LEM';
UPDATE ar_ling_reg_sub_layer SET present_part = 'III', present_shape = 'table',    present_title_en = 'Objects and prepositions',        present_title_ar = 'التعدية واللزوم',   present_icon = 'arrow.triangle.branch',  present_order = 41  WHERE sub_code = '20-GOV';
UPDATE ar_ling_reg_sub_layer SET present_part = 'III', present_shape = 'table',    present_title_en = 'Sound changes',                   present_title_ar = 'الإعلال والإبدال',  present_icon = 'character.textbox',      present_order = 42  WHERE sub_code = '24-ILAL';
UPDATE ar_ling_reg_sub_layer SET present_part = 'III', present_shape = 'table',    present_title_en = 'How the Arabs said it',           present_title_ar = 'اللغات والروايات',  present_icon = 'quote.bubble',           present_order = 43  WHERE sub_code = '02-VARI';
UPDATE ar_ling_reg_sub_layer SET present_part = 'V',   present_shape = 'compare',  present_title_en = 'Its opposite',                    present_title_ar = 'الأضداد',           present_icon = 'arrow.left.arrow.right', present_order = 60  WHERE sub_code = '30-KIN';
UPDATE ar_ling_reg_sub_layer SET present_part = 'V',   present_shape = 'tiles',    present_title_en = 'The letters, shuffled',           present_title_ar = 'التقاليب',          present_icon = 'shuffle',                present_order = 61  WHERE sub_code = '06-TAQL';
UPDATE ar_ling_reg_sub_layer SET present_part = 'V',   present_shape = 'quotes',   present_title_en = 'What scholars of the Qurʾān note', present_title_ar = 'أقوال الدارسين',  present_icon = 'graduationcap',          present_order = 62  WHERE sub_code = '52-SCHOL';
UPDATE ar_ling_reg_sub_layer SET present_part = 'VI',  present_shape = 'petals',   present_title_en = 'To remember it',                  present_title_ar = 'للحفظ',             present_icon = 'brain.head.profile',     present_order = 70  WHERE sub_code = '72-MEM';
