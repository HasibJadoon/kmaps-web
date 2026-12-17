-- My day (owner 2026-12-17): the app is for viewing and auditing the 100 days; Claude logs. A Qurʾān tick carries
-- what was read ("Ghāfir 40:1–9"), so a day can be checked later. No new table: a note on the existing tick.
ALTER TABLE core_body_routine_done ADD COLUMN note TEXT;
