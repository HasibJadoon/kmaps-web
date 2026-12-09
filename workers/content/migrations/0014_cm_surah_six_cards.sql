-- A sūra's doc space as six fixed cards (owner 2026-12-10): Words · Root · Translation · Explanation ·
-- Questions bank · Tafsīr. Their own shelf, domain_key 'quran_surah', so the Notes library's 'quran' shelf is untouched.
-- members_json lists the note kinds/categories/tags and document types each card holds; a new kind joins a card here.
ALTER TABLE cm_note_group ADD COLUMN members_json TEXT;

-- 0013's per-type quran rows are replaced by the six cards ('vocabulary' stays: the Notes library uses it).
DELETE FROM cm_note_group WHERE domain_key = 'quran' AND group_key IN
  ('reading','tafsir_study','episode_seeds','episode','script','reference','teaching_note','study','deck','artifact');

INSERT OR REPLACE INTO cm_note_group (domain_key, group_key, title, title_ar, icon, accent, sort_order, members_json) VALUES
  ('quran_surah', 'words',       'Words',          'الكلمات',      'character.book.closed', '#C8A46A', 1, '["word","words","lexicon","sarf","vocab_word"]'),
  ('quran_surah', 'root',        'Root',           'الجذر',        'leaf',                  '#8A88B4', 2, '["root","roots","root_study"]'),
  ('quran_surah', 'translation', 'Translation',    'الترجمة',      'globe',                 '#7EAAB0', 3, '["translation","tarjama"]'),
  ('quran_surah', 'explanation', 'Explanation',    'الشرح',        'text.book.closed',      '#9DB89A', 4, '["explanation","reading","episode_seeds","episode","script","teaching_note","study","deck","artifact"]'),
  ('quran_surah', 'questions',   'Questions bank', 'بنك الأسئلة',  'questionmark.bubble',   '#E8C060', 5, '["questions","question_bank","key_term_questions","vocabulary"]'),
  ('quran_surah', 'tafsir',      'Tafsīr',         'التفسير',      'books.vertical',        '#D98B6A', 6, '["tafsir","tafsir_study","reference"]');
