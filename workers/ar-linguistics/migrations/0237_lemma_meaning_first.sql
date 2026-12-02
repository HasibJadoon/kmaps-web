-- A word's page leads with its meaning (owner, 2026-12-02: "the purpose is understanding the meaning — at first glance
-- every flavour of meaning, all unique; not family tags"): a first part, "Its meanings at a glance", and every part an
-- order, so the grammar ("The word") sits near the end. Order is data.
INSERT OR REPLACE INTO ar_ling_reg_present_key (key, kind, value_json, note) VALUES
 ('part:lemma:M',   'label', '{"en":"Its meanings at a glance","ar":"معانيه","sub":"Every shade of meaning this word carries, each once","tone":"#E8C96A","order":0}', 'lemma part M — meaning first'),
 ('part:lemma:II',  'label', '{"en":"Its family","ar":"الصرف","sub":"The verb it belongs to, every form of it, and the range of each","tone":"#4BA8A4","order":1}', 'lemma part II'),
 ('part:lemma:III', 'label', '{"en":"Its meaning","ar":"المعنى","sub":"How the meaning moves, and what the dictionaries say","tone":"#9B7BD8","order":2}', 'lemma part III'),
 ('part:lemma:IV',  'label', '{"en":"How it is used","ar":"الاستعمال","sub":"The patterns it is built into, each with its āyah","tone":"#E0574A","order":3}', 'lemma part IV'),
 ('part:lemma:V',   'label', '{"en":"In the Qurʾān","ar":"في القرآن","sub":"Each meaning it carries in the Qurʾān, how often, and where","tone":"#E8C96A","order":4}', 'lemma part V'),
 ('part:lemma:VI',  'label', '{"en":"Around it","ar":"ما حوله","sub":"Words near it, and words against it","tone":"#5691DA","order":5}', 'lemma part VI'),
 ('part:lemma:I',   'label', '{"en":"The word","ar":"اللفظة","sub":"Its pattern, its kind, where it comes from","tone":"#F2B233","order":6}', 'lemma part I'),
 ('part:lemma:VII', 'label', '{"en":"Remember it","ar":"للحفظ","sub":"One picture to keep it","tone":"#CFC6B2","order":7}', 'lemma part VII');
