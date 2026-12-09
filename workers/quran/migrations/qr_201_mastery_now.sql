-- Mastery · now (owner 2026-12-10): "Root دحض, just 1 → its linked roots → synthesis → km_content root story slides;
-- old ones after a line". The roots being mastered now are picked by hand: one 'mastery_root' row each (key = the root
-- as AL writes it, extra.uid = its AL id); 'mastery_head' names the two sections. Served by GET /qr/mastery/now.
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, min_value, extra_json, sort) VALUES
('mastery_head', 'head', 'Now mastering', 'أُتْقِنُ الآن', 'The root you are working on: where its meaning starts, the roots it links to, its synthesis and story', NULL, NULL, NULL,
 '{"olderTitle":"Practised before","olderTitleAr":"مِمَّا سَبَقَ"}', 0),
('mastery_root', 'دحض', 'دحض', 'دحض', 'Ghāfir 40:5 — لِيُدْحِضُوا بِهِ الْحَقَّ', NULL, '#E07A5F', NULL, '{"uid":"8e655777a8015522e464889736"}', 0);
