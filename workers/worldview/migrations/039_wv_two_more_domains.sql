-- 039: two works stand on one more shelf each, beside the ones they have (added last, so their main domain stays).
UPDATE wv_sources SET meta_json = json_insert(meta_json, '$.domains[#]', 'colonialism'), updated_at = datetime('now')
 WHERE id = 'src-col-sen-poverty-famines'
   AND NOT EXISTS (SELECT 1 FROM json_each(wv_sources.meta_json, '$.domains') WHERE value = 'colonialism');
UPDATE wv_sources SET meta_json = json_insert(meta_json, '$.domains[#]', 'art'), updated_at = datetime('now')
 WHERE id = 'src-orx-art-description-egypte'
   AND NOT EXISTS (SELECT 1 FROM json_each(wv_sources.meta_json, '$.domains') WHERE value = 'art');
