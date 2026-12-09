-- Owner 2026-12-10: Expression, Grammar and Balāgha are linguistic layers, not note cards —
-- they moved to the sūra's Linguistics screen (qr_214). Back to six doc-space cards.
DELETE FROM cm_note_group WHERE domain_key = 'quran_surah' AND group_key IN ('expression','grammar','balagha');
UPDATE cm_note_group SET sort_order = sort_order - 3 WHERE domain_key = 'quran_surah' AND group_key IN ('translation','explanation','questions','tafsir');
