-- The skills the Master cards already hold (owner 2026-12-10: "remove all duplicate … any concept again repeating, just
-- the necessary"): under Master, the Drill page leaves these out. Grammar ← irab/grammar/ss · Balāgha ← balagha ·
-- Expressions ← idiom/expression · Root stories ← arc/meaning_arc · Words ← vocab/sarf · Root ← lexicon.
UPDATE qr_study_label
   SET extra_json = json_set(COALESCE(extra_json, '{}'), '$.covers',
                             json('["irab","grammar","ss","balagha","idiom","expression","arc","meaning_arc","vocab","sarf","lexicon"]'))
 WHERE scope = 'mastery_head';
