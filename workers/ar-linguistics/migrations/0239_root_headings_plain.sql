-- The root page's headings as a Qurʾān student would say them (owner, 2026-12-02: "headings from the reader's side,
-- non-technical"). Only the English/Arabic titles of the registry rows the root page draws change.
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'Where the meaning starts', present_title_ar = 'أصل المعنى'            WHERE sub_code = '12-ASL';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'Step by step',             present_title_ar = 'خطوة خطوة'             WHERE sub_code = '16-TAT';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'One path of meaning',      present_title_ar = 'مسار المعنى'            WHERE sub_code = '17-ARC';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'Where the meaning points', present_title_ar = 'اتجاهات المعنى'         WHERE sub_code = '15-AXIS';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'Its word groups',          present_title_ar = 'مجموعات كلماته'         WHERE sub_code = '32-FIELD';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'Its words and their patterns', present_title_ar = 'كلماته وأوزانها'    WHERE sub_code = '200-LEM';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'With prepositions',        present_title_ar = 'مع حروف الجر'           WHERE sub_code = '20-GOV';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'Letter changes',           present_title_ar = 'تغيّر الحروف'           WHERE sub_code = '24-ILAL';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'Other ways the Arabs said it', present_title_ar = 'لغات العرب'         WHERE sub_code = '02-VARI';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'Its opposite',             present_title_ar = 'ضدّه'                  WHERE sub_code = '30-KIN';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'Same letters, other roots', present_title_ar = 'الحروف نفسها، جذور أخرى' WHERE sub_code = '06-TAQL';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'What the scholars add',    present_title_ar = 'ما يضيفه العلماء'       WHERE sub_code = '52-SCHOL';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'A picture to remember',    present_title_ar = 'صورة للحفظ'            WHERE sub_code = '72-MEM';
