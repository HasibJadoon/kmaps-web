-- Tafsīr outside the Qurʾān (owner 2026-12-10): the atlas Tafsīr room is homed in its own Apps room and left out here.
UPDATE qr_study_label SET extra_json = json_set(COALESCE(extra_json, '{}'), '$.home', 'tafsir') WHERE scope = 'room' AND key = 'tafsir';
