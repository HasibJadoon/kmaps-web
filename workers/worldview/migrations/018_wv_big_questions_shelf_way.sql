-- Faiths ▸ Big questions opens straight onto its questions (owner 2026-12-04: "clean here, should be all questions").
-- The shelf itself carries the way; the one 'way' row under it (shown as a single planned stop on a timeline) goes.
-- Applied by hand on 2026-12-04, like 017.
UPDATE wv_atlas SET way = 'big-questions' WHERE id = 'AT:faiths.big-questions';
DELETE FROM wv_atlas WHERE id = 'AT:faiths.big-questions.topics';
