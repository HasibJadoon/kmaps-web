-- A word's page in seven parts, always in this order (owner, 2026-12-02: "all lemma — proper heading and grouping"):
-- each part's title (English · Arabic), its one-line subtitle in easy English, and its tone — data, not code.
INSERT OR REPLACE INTO ar_ling_reg_present_key (key, kind, value_json, note) VALUES
 ('part:lemma:I',   'label', '{"en":"The word","ar":"اللفظة","sub":"What it is: its pattern, its kind, where it comes from","tone":"#F2B233"}', 'lemma part I'),
 ('part:lemma:II',  'label', '{"en":"Its family","ar":"الصرف","sub":"The verb it belongs to, every form of it, and how it is used","tone":"#4BA8A4"}', 'lemma part II'),
 ('part:lemma:III', 'label', '{"en":"Its meaning","ar":"المعنى","sub":"How the meaning moves, and what the dictionaries say","tone":"#9B7BD8"}', 'lemma part III'),
 ('part:lemma:IV',  'label', '{"en":"How it is used","ar":"الاستعمال","sub":"The patterns it is built into, each with its āyah","tone":"#E0574A"}', 'lemma part IV'),
 ('part:lemma:V',   'label', '{"en":"In the Qurʾān","ar":"في القرآن","sub":"Each meaning it carries in the Qurʾān, how often, and where","tone":"#E8C96A"}', 'lemma part V'),
 ('part:lemma:VI',  'label', '{"en":"Around it","ar":"ما حوله","sub":"Words near it, and words against it","tone":"#5691DA"}', 'lemma part VI'),
 ('part:lemma:VII', 'label', '{"en":"Remember it","ar":"للحفظ","sub":"One picture to keep it","tone":"#CFC6B2"}', 'lemma part VII');
