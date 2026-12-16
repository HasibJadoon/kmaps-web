-- The channels that film on their own phones (the Camera app) and steer the talk with the slides in the code room:
-- on these, an episode whose scenes are a read-along deck (CM:DOC) opens its Slides from the main button, not the
-- in-app recorder. Owner 2026-12-16: "me and Ali will film on our mobile camera … slide with Durable Object that
-- controls conversation flow".
INSERT OR REPLACE INTO st_token (key, kind, value) VALUES ('flow.slides_room', 'flow', 'SHOW:dozawiya');
INSERT OR REPLACE INTO st_label (key, locale, text) VALUES ('section.slides', 'en', 'Slides — open the room');
