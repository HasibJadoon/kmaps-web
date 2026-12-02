-- Word-page and root-page headings a Qurʾān student would use, no subtitles (owner, 2026-12-02: "all headings
-- cleaner, easy English; from the Qurʾān reader's side").
UPDATE ar_ling_reg_present_key SET value_json = '{"en":"Its verb family","ar":"الصرف","tone":"#4BA8A4","order":1}' WHERE key = 'part:lemma:II';
UPDATE ar_ling_reg_present_key SET value_json = '{"en":"More on its meaning","ar":"المزيد عن معناه","tone":"#9B7BD8","order":2}' WHERE key = 'part:lemma:III';
UPDATE ar_ling_reg_present_key SET value_json = '{"en":"In the Qurʾān","ar":"في القرآن","tone":"#E0574A","order":3}' WHERE key = 'part:lemma:IV';
UPDATE ar_ling_reg_present_key SET value_json = '{"en":"In the Qurʾān","ar":"في القرآن","tone":"#E8C96A","order":4}' WHERE key = 'part:lemma:V';
UPDATE ar_ling_reg_present_key SET value_json = '{"en":"Words around it","ar":"ما حوله","tone":"#5691DA","order":5}' WHERE key = 'part:lemma:VI';
UPDATE ar_ling_reg_present_key SET value_json = '{"en":"How the books define it","ar":"تعريفه في الكتب","tone":"#F2B233","order":6}' WHERE key = 'part:lemma:I';
UPDATE ar_ling_reg_present_key SET value_json = '{"en":"Remember it","ar":"للحفظ","tone":"#CFC6B2","order":7}' WHERE key = 'part:lemma:VII';
UPDATE ar_ling_reg_sub_layer SET present_title_en = 'Topics it comes up in', present_title_ar = 'مواضيعه' WHERE sub_code = '32-FIELD';
