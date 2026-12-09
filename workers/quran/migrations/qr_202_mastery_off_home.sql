-- The Mastery door moved off the Qurʾān home into the Drill screen (owner 2026-12-10: "Here in Drill, on top"),
-- so the home's 'mastery' step label is not drawn any more.
DELETE FROM qr_study_label WHERE scope = 'step' AND key = 'mastery';
