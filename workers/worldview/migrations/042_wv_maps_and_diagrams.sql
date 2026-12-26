-- Maps & Diagrams: one door on the Worldview home for everything drawn — the node graphs and the charts, maps and
-- tables — each on the shelf of its subject (meta_json.group). Idempotent. The diagrams themselves are content rows
-- (wv_graph_projections, projection_type 'diagram'), written by kmaps-resources scripts/worldview/load_quran_text_debate.py diagrams.
INSERT INTO wv_atlas (id, parent_id, kind, title, title_ar, tagline, sort_order, way, status)
VALUES ('AT:home.drawn', 'AT:home', 'way', 'Maps & Diagrams', 'الخرائط والمخططات',
        'Every map, chart and argument graph, by subject', 4, 'maps', 'live')
ON CONFLICT(id) DO UPDATE SET title = excluded.title, title_ar = excluded.title_ar, tagline = excluded.tagline,
  sort_order = excluded.sort_order, way = excluded.way, status = 'live', updated_at = datetime('now');
UPDATE wv_atlas SET title = 'Maps & Diagrams', title_ar = 'الخرائط والمخططات',
  tagline = 'Every map, chart and argument graph, by subject', updated_at = datetime('now')
 WHERE id = 'AT:instruments.time-place.maps';
UPDATE wv_graph_projections SET meta_json = json_set(coalesce(meta_json, '{}'), '$.group', 'Qurʾān · Preservation', '$.order', 0)
 WHERE id = 'wv-proj-island-quran-text';
UPDATE wv_graph_projections SET meta_json = json_set(coalesce(meta_json, '{}'), '$.group', 'Argument maps')
 WHERE projection_type = 'island' AND id <> 'wv-proj-island-quran-text';
UPDATE wv_renderer_presets SET config_json = json_patch(config_json, '{"labels":{
  "title":"Maps & Diagrams","band_title":"MAPS & DIAGRAMS","band_subtitle":"everything drawn, by subject",
  "separate_note":"Tap one to open it. An argument graph opens folded: tap a dot to see its answer and its sources.",
  "other_group":"Other",
  "kind.graph":"Argument graph","kind.spans":"Timeline chart","kind.map":"Map","kind.matrix":"Comparison table",
  "kind.diagram":"Diagram"}}')
 WHERE id = 'WVUI:maps';
