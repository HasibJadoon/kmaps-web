-- Master's big root card is gone (owner 2026-12-10: "Remove this"); the heading's line now names the seven drill doors.
UPDATE qr_study_label SET detail = 'Drill the root you are working on: the root, its story, its words, expressions, difficult translation, grammar and balāgha'
 WHERE scope = 'mastery_head';
