-- Only conceptual skills on the Drill page (owner 2026-12-10: "Remove that have not conceptual · some type of drills"):
-- listening, recitation, ordering and matching skills are marked and /qr/practice/home leaves them out.
UPDATE qr_study_label SET extra_json = json_set(COALESCE(extra_json, '{}'), '$.conceptual', json('false'))
 WHERE scope = 'skill' AND key IN ('fill','mark','order','hear','shadow','tafsir_listen','tafsir_hear','pairs','reading');
