-- 030: the person page's Projects section — each Research card that uses them (follows 029).
UPDATE wv_renderer_presets SET config_json = json_set(config_json,
  '$.labels.projects_caps', 'PROJECTS',
  '$.labels.projects_line', 'Where Research uses them — each card opens')
 WHERE id = 'WVUI:person';
