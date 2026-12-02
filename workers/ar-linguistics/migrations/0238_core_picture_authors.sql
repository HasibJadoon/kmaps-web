-- The root's Core Picture (owner, 2026-12-02: "just Core Picture main heading, then author → presents"): the aṣl layer
-- is drawn as one row per author — who, then what he gives as the first meaning — instead of a timeline + quote.
UPDATE ar_ling_reg_sub_layer SET present_shape = 'authors' WHERE sub_code = '12-ASL';

-- each book's own author under one short name (the full lineage names and "author, book" forms were mixed in);
-- authorities a book quotes (al-Azharī inside the Lisān, …) are left as they are
UPDATE ar_ling_root_asl SET authority_ar = 'ابن دريد'          WHERE source_slug = 'ibn_durayd_jamharat_lugha' AND authority_ar IN ('أبو بكر محمد بن الحسن بن دريد الأزدي', 'ابن دريد، جمهرة اللغة');
UPDATE ar_ling_root_asl SET authority_ar = 'الجوهري'           WHERE source_slug = 'jawhari_sihah' AND authority_ar IN ('أبو نصر إسماعيل بن حمّاد الجوهري', 'إسماعيل بن حماد الجوهري', 'الجوهري، الصحاح');
UPDATE ar_ling_root_asl SET authority_ar = 'الخليل بن أحمد'    WHERE source_slug = 'khalil_kitab_ayn' AND authority_ar IN ('الخليل بن أحمد الفراهيدي', 'الخليل بن أحمد، كتاب العين');
UPDATE ar_ling_root_asl SET authority_ar = 'ابن فارس'          WHERE source_slug = 'maqayis_lugha' AND (authority_ar IS NULL OR authority_ar IN ('أبو الحسين أحمد بن فارس', 'أبو الحسين أحمد بن فارس بن زكريا الرازي', 'أحمد بن فارس'));
UPDATE ar_ling_root_asl SET authority_ar = 'الراغب الأصفهاني'  WHERE source_slug = 'raghib_mufradat' AND authority_ar = 'أبو القاسم الحسين بن محمد الراغب الأصفهاني';
UPDATE ar_ling_root_asl SET authority_ar = 'الفيومي'           WHERE source_slug = 'fayyumi_misbah_munir' AND authority_ar = 'الفيّومي، المصباح المنير';
UPDATE ar_ling_root_asl SET authority_ar = 'الصغاني'           WHERE source_slug = 'ubab_zakhir' AND authority_ar IS NULL;
