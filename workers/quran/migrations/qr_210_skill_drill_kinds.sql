-- Each skill names the drill kinds it files (QR:<kind>:…), so the Drill page can flag it TO MASTER when any of them is
-- still to master (owner 2026-12-10: "all drills, one property — to master — sorted on top"). Default: the skill's key
-- and source; these differ.
UPDATE qr_study_label SET extra_json = json_set(COALESCE(extra_json, '{}'), '$.drills', json('["ss","sentpart","wordclass"]')) WHERE scope = 'skill' AND key = 'ss';
UPDATE qr_study_label SET extra_json = json_set(COALESCE(extra_json, '{}'), '$.drills', json('["question","questions"]')) WHERE scope = 'skill' AND key = 'questions';
UPDATE qr_study_label SET extra_json = json_set(COALESCE(extra_json, '{}'), '$.drills', json('["arc2","meaning_arc"]')) WHERE scope = 'skill' AND key = 'meaning_arc';
UPDATE qr_study_label SET extra_json = json_set(COALESCE(extra_json, '{}'), '$.drills', json('["gt"]')) WHERE scope = 'skill' AND key LIKE 'gt\_%' ESCAPE '\';
UPDATE qr_study_label SET extra_json = json_set(COALESCE(extra_json, '{}'), '$.drills', json('["tafsirq","tafsir_meaning"]')) WHERE scope = 'skill' AND key = 'tafsir_meaning';
