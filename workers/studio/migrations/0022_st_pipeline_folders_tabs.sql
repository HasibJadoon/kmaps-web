-- 0022 · The pipeline matches the iCloud folder, and an episode's tabs are data (owner, 2026-12-01: "each step is a
-- tab … that pipeline structure both in DB and iCloud should match").
--
-- st_stage.folder        the step folder a stage watches, relative to the episode folder (1_LONG/03_REVIEW/audio …)
-- st_workflow_tab        an episode's tabs per workflow — Overview · Script · Scenes · Audio · Delivered for a film —
--                        each with the folders it reads and the kind of view the apps draw for it
-- The rows themselves come from kmaps-resources docs/studio/registry (workflow.json) through `studio.py registry sync`.

ALTER TABLE st_stage ADD COLUMN folder TEXT;

CREATE TABLE IF NOT EXISTS st_workflow_tab (
  workflow_ref  TEXT NOT NULL REFERENCES st_workflow(id),
  key           TEXT NOT NULL,                  -- overview · script · scenes · audio · delivered
  seq           INTEGER NOT NULL,
  label_key     TEXT NOT NULL,                  -- st_label (tab.…)
  kind          TEXT NOT NULL,                  -- overview | script | scenes | audio | delivered | files
  folders_json  TEXT NOT NULL DEFAULT '[]',     -- folders it reads, relative to the episode folder
  PRIMARY KEY (workflow_ref, key)
);
