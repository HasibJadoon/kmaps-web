-- An episode's research pages for the Qurʾān (Do Zāwiya dz-qr), the same shape as Worldview's episode pages
-- (wv_notes note_type 'episode_page'): the topic, the research, each discussion (its recording, arguments, Claude's
-- analysis in meta.discussion), the master flow. Owner 2026-12-18: "same structure for both".
--   meta: key, seq, subtitle, icon, kind, kicker, opens, passages [QR:SP:…], sources [{id,title,source_type,url,role,why}],
--         discussion {…}
CREATE TABLE IF NOT EXISTS qr_episode_page (
  id            TEXT PRIMARY KEY,               -- qr-page:<series>:<no>:<key>
  episode_ref   TEXT NOT NULL,                  -- EP:dz-qr:001
  title         TEXT NOT NULL,
  body_md       TEXT NOT NULL DEFAULT '',
  core_user_ref TEXT,
  core_ws_ref   TEXT,
  meta_json     TEXT NOT NULL DEFAULT '{}',
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS ix_qr_episode_page_episode ON qr_episode_page (episode_ref);
