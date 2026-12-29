-- 0019: دحض's picture in 16:9, the reader's frame (the 4:3 one of 0018 left a gap and lost the firm sandal in the fade).
UPDATE cm_documents SET meta_json = json_set(meta_json, '$.images[0].url', '/api/ar/audio/roots/dahd/img/dahd_01_scene_wide.jpg'),
       updated_at = strftime('%Y-%m-%dT%H:%M:%SZ','now') WHERE doc_id = 'CM:DOC:qr:root:dhd';
