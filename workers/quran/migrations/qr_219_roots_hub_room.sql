-- The Quran Roots hub as a room on the Qurʾān home, second after Surahs.
UPDATE qr_study_label SET sort = sort + 1 WHERE scope = 'room' AND key IN ('ulum', 'lexicon', 'research', 'tafsir') AND sort < 5
  AND NOT EXISTS (SELECT 1 FROM qr_study_label WHERE scope = 'room' AND key = 'roots');
INSERT OR REPLACE INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, sort, extra_json) VALUES
('room', 'roots', 'Burhan Academy', 'أَكَادِيمِيَّة البُرهَان', 'The Qurʾān sūra by sūra: its roots, themes, motifs and stories — read, watched, heard and drilled', 'tree', '#D8B657', 1,
 '{"destination":{"kind":"link","url":"com.kmaps.app://lexicon/hub/quran-roots"}}');

-- the hub is more than roots (themes, stories): its own title follows the room's
UPDATE qr_study_label SET label = 'Burhan Academy', label_ar = 'أَكَادِيمِيَّة البُرهَان',
       detail = 'The Qurʾān sūra by sūra: its roots, themes, motifs and stories — read, watched, heard and drilled'
 WHERE scope = 'roots_hub' AND key = 'title';
