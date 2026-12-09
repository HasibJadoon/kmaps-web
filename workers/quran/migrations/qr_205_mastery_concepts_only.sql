-- Under Master only conceptual skills stay (owner 2026-12-10: "other only conceptual stays, all other goes"):
-- the skills a Master card holds (Root ← lexicon/arc/meaning_arc · Word ← vocab/sarf · Expression ← expression ·
-- Verbal idiom ← idiom · Satellite/motif ← keyterm · Grammar ← irab/grammar/ss · Balāgha ← balagha) and the
-- non-conceptual ones (listening, recitation, ordering, matching) are left off the Drill page under Master.
UPDATE qr_study_label
   SET extra_json = json_set(COALESCE(extra_json, '{}'), '$.covers',
                             json('["irab","grammar","ss","balagha","idiom","expression","arc","meaning_arc","vocab","sarf","lexicon","keyterm","fill","mark","order","hear","shadow","tafsir_listen","tafsir_hear","pairs","reading"]'))
 WHERE scope = 'mastery_head';
UPDATE qr_study_label SET detail = 'Drill the root you are working on, concept by concept'
 WHERE scope = 'mastery_head';
