-- Faiths ▸ Big questions: the questions every faith answers (the creation story first).
-- The shelf holds one way; the way lists the topics with no book (GET /big-questions), so a new topic needs no row here.
-- Applied by hand on 2026-12-04 (013/014 are not in d1_migrations either: do not run `migrations apply` blind).
INSERT OR IGNORE INTO wv_atlas (id, parent_id, kind, title, title_ar, tagline, sort_order, status)
VALUES ('AT:faiths.big-questions', 'AT:faiths', 'shelf', 'Big questions', 'الأسئلة الكبرى',
        'The questions every faith answers, read side by side', 7, 'live');

INSERT OR IGNORE INTO wv_atlas (id, parent_id, kind, title, title_ar, tagline, sort_order, way, status)
VALUES ('AT:faiths.big-questions.topics', 'AT:faiths.big-questions', 'way', 'Big questions', 'الأسئلة الكبرى',
        'Each topic with its main question, and the topics that grow from it', 1, 'big-questions', 'live');
