-- Grammar and balāgha are not about the root (owner 2026-12-10): Master holds Lexical and Verse alone, so the grammar
-- skills (iʿrāb, grammar, sentence structure, balāgha) stay on the Drill page under it.
UPDATE qr_study_label
   SET extra_json = json_set(COALESCE(extra_json, '{}'), '$.covers',
                             json('["idiom","expression","arc","meaning_arc","vocab","sarf","lexicon","keyterm","fill","mark","order","hear","shadow","tafsir_listen","tafsir_hear","pairs","reading"]')),
       detail = 'Drill the root you are working on — its words, expressions and verses'
 WHERE scope = 'mastery_head';
