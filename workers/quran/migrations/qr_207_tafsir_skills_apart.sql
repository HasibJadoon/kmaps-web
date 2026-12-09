-- Tafsīr all separate, not in the Qurʾān drill (owner 2026-12-10): every tafsīr skill is marked home = 'tafsir' and
-- /qr/practice/home leaves it out. Tafsīr is its own path (see the 2026-11-25 decision).
UPDATE qr_study_label SET extra_json = json_set(COALESCE(extra_json, '{}'), '$.home', 'tafsir')
 WHERE scope = 'skill' AND key LIKE 'tafsir%';
