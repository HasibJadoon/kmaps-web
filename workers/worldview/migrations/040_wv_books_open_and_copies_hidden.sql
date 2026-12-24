-- 040: books whose text is stored open from the Library, and four weaker copies leave its shelves.
-- The Library opens a work at the text that names it (corpus meta_json.wv_source_id). These books named their text
-- (source meta_json.corpus_id) but the text did not name them back. Only a text that names no work yet is filled in.
-- The Muqaddima named another book (al-Dhahabī's Siyar); its text is the first volume of Ibn Khaldūn's History.
-- Left out: two abridgements, which name the full works (those open under their own titles).
UPDATE wv_sources SET meta_json = json_set(meta_json, '$.corpus_id', 'wv-corp-lib-4569'), updated_at = datetime('now')
 WHERE id = 'wv-src-muqaddimat-ibn-khaldun' AND json_extract(meta_json, '$.corpus_id') = 'wv-corp-lib-3974';
UPDATE wv_scriptural_corpora
   SET meta_json = json_set(ifnull(wv_scriptural_corpora.meta_json, '{}'), '$.wv_source_id', s.id)
  FROM (SELECT id, json_extract(meta_json, '$.corpus_id') AS cid FROM wv_sources
         WHERE ifnull(source_type, '') <> 'arc' AND json_extract(meta_json, '$.corpus_id') IS NOT NULL
           AND id NOT IN ('wv-src-mukhtasar-jami-al-ulum-wa-al-hikam',
                          'wv-src-mukhtasar-lataif-al-maarif', 'src-lbr-cat-cromer-modern-egypt')) AS s
 WHERE s.cid = wv_scriptural_corpora.id
   AND json_extract(wv_scriptural_corpora.meta_json, '$.wv_source_id') IS NULL;

-- hidden, not deleted: each names the copy kept in its place (remove $.hidden to bring one back)
UPDATE wv_sources SET meta_json = json_set(meta_json, '$.hidden', json('true'), '$.kept_as', 'src-orx-cromer-modern-egypt-v2'), updated_at = datetime('now') WHERE id = 'src-lbr-cat-cromer-modern-egypt';
UPDATE wv_sources SET meta_json = json_set(meta_json, '$.hidden', json('true'), '$.kept_as', 'src-facchine-lzyQeXBaggg'), updated_at = datetime('now') WHERE id = 'src-facchine-01ASPF_-XFI';
UPDATE wv_sources SET meta_json = json_set(meta_json, '$.hidden', json('true'), '$.kept_as', 'src-facchine-7sDr0gNeJts'), updated_at = datetime('now') WHERE id = 'src-facchine-XwyikkGGJZM';
UPDATE wv_sources SET meta_json = json_set(meta_json, '$.hidden', json('true'), '$.kept_as', 'src-facchine-MgzNAAXORhQ'), updated_at = datetime('now') WHERE id = 'src-facchine-rss-Buzzsprout13475903';
