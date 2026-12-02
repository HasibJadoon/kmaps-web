-- Short Arabic titles for the books that had none (they name a book inside an arrow of the root page).
UPDATE ar_ling_source SET title_short_ar = 'التهذيب' WHERE slug = 'azhari_tahdhib_lugha' AND title_short_ar IS NULL;
UPDATE ar_ling_source SET title_short_ar = 'المحكم'  WHERE slug = 'ibn_sidah_muhkam' AND title_short_ar IS NULL;
UPDATE ar_ling_source SET title_short_ar = 'الأساس'  WHERE slug = 'zamakhshari_asas_balagha' AND title_short_ar IS NULL;
-- Lane: his year on his aṣl rows (d. 1293 AH / 1876 CE), and a book title that is not just his name
UPDATE ar_ling_root_asl SET death_hijri = 1293 WHERE source_slug = 'lane_lexicon' AND death_hijri IS NULL;
UPDATE ar_ling_source SET title_short_ar = 'معجم لين' WHERE slug = 'lane_lexicon';
