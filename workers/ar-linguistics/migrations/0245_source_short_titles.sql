-- Short Arabic titles for the books that had none (they name a book inside an arrow of the root page).
UPDATE ar_ling_source SET title_short_ar = 'التهذيب' WHERE slug = 'azhari_tahdhib_lugha' AND title_short_ar IS NULL;
UPDATE ar_ling_source SET title_short_ar = 'المحكم'  WHERE slug = 'ibn_sidah_muhkam' AND title_short_ar IS NULL;
UPDATE ar_ling_source SET title_short_ar = 'الأساس'  WHERE slug = 'zamakhshari_asas_balagha' AND title_short_ar IS NULL;
