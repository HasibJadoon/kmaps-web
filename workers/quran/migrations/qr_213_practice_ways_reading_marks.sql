-- Apps → Practice → Qurʾān (owner 2026-12-10): three cards — Active Reading · Finished Reading · Drills.
-- Active Reading = the Sūra index and the muṣḥaf, where a word's bar queues what needs going deeper
-- (scope reading_mark: word · root · expression · grammar · tafsir, in that order on the bar; 'note' the sticky note,
-- 'read' the "last reading done" bookmark). Finished Reading = the queue sūra by sūra, drilled to deepen and memorise it.
-- reading_mark extra.skills: the skills a queued item of that kind is drilled through, scoped to its āyah.
-- extra.short: the one letter on the Sūra index strip.
DELETE FROM qr_study_label WHERE scope IN ('practice_way', 'reading_mark');
INSERT INTO qr_study_label (scope, key, label, label_ar, detail, icon, color, extra_json, sort) VALUES
 ('practice_way', 'active',   'Active Reading',   'القِراءَةُ الواعِيَة', 'Read the muṣḥaf — hold a word to queue the word, its root, an expression, its grammar or the tafsīr', 'book.pages', '#C9A227', NULL, 1),
 ('practice_way', 'finished', 'Finished Reading', 'ما قَرَأْت',          'Your queue, sūra by sūra — the weak spots, deepened and memorised as your own drill set', 'checklist', '#7FB7A4', NULL, 2),
 ('practice_way', 'drills',   'Drills',           'تَمارين',            'Every skill by concept — level, scope, TO MASTER first', 'square.grid.3x3.fill', '#E07A5F', NULL, 3),
 ('reading_mark', 'word',       'Word',       'الكَلِمَة',   'This word, here',                    'character.book.closed', '#6FA8DC', '{"skills":["vocab","sarf","nearsyn","keyterm"],"short":"W","span":"word"}', 1),
 ('reading_mark', 'root',       'Root',       'الجَذْر',     'This word''s root',                  'arrow.triangle.branch', '#A78BDA', '{"skills":["meaning_arc","lexicon"],"short":"R","span":"word"}', 2),
 ('reading_mark', 'expression', 'Expression', 'التَّعْبِير', 'The words you dragged across',       'text.quote',            '#E0A458', '{"skills":["expression","idiom"],"short":"E","span":"range"}', 3),
 ('reading_mark', 'grammar',    'Grammar',    'النَّحْو',    'How this word sits in its sentence', 'text.alignright',       '#7FB7A4', '{"skills":["ss","reading","irab","grammar"],"short":"G","span":"word"}', 4),
 ('reading_mark', 'tafsir',     'Tafsīr',     'التَّفْسِير', 'What the commentators say on this āyah', 'books.vertical',     '#E07A5F', '{"skills":["tafsir_meaning","tafsir_read"],"short":"T","span":"ayah"}', 5),
 ('reading_mark', 'note',       'Note',       'مُلاحَظَة',   'A line in your own words, at this āyah', 'note.text',          '#E8C060', '{"span":"ayah"}', 6),
 ('reading_mark', 'read',       'Read to here', 'قَرَأْتُ إلى هُنا', 'Last reading done',          'bookmark.fill',         '#C9A227', '{"span":"ayah"}', 7);
