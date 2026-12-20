-- 033: a work with no chapters on file: no empty contents box; its link opens it where it lives.
UPDATE wv_renderer_presets SET config_json = json_set(config_json,
  '$.labels.open_link', 'Open where it lives',
  '$.labels.not_held', 'Not held here yet — named in the record')
 WHERE id = 'WVUI:source';
