-- The Qurʾān's Research room (owner 2026-12-18: "here should have Research in QR also"): each Do Zāwiya episode's
-- topic, sources, discussions, Claude's analysis and master flow, the same Research as Worldview's, scoped to the Qurʾān.
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, extra_json, sort) VALUES
('room', 'research', 'Research', 'البَحْث', 'Each episode: its passages, sources, our discussions, Claude''s analysis and the master flow',
 'magnifyingglass', '#4FB3A9', '{"destination":{"kind":"link","url":"com.kmaps.app://research?scope=quran"}}', 3);
