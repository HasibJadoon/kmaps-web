-- Owner 2026-12-10: Ling holds the language data only. Tarjama and Tafsīr were never built at sūra level and Tafsīr has
-- its own room; translation and tafsīr notes stay on the doc space.
DELETE FROM qr_study_label WHERE scope = 'linguistics_card' AND key IN ('tarjama','tafsir');
