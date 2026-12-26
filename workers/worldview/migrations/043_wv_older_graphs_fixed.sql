-- The five older graphs, put right (data only; idempotent):
--  1. each on the shelf of its subject (Maps & Diagrams lists by meta_json.group);
--  2. al-Rūm 30:2–6 had 136 nodes and only 27 links — its rows already say what belongs to what
--     (data_json.claim_id / concept_id / cluster_id), so those become links: source → claim, claim → idea, idea → group;
--  3. a colour and a plain word for every kind of node these graphs use, and plain words for their commonest links.
UPDATE wv_graph_projections SET meta_json = json_set(coalesce(meta_json, '{}'), '$.group', 'Qurʾān · Sūrat al-Rūm') WHERE id = 'wv-proj-island-al-rum';
UPDATE wv_graph_projections SET meta_json = json_set(coalesce(meta_json, '{}'), '$.group', 'Qurʾān · Sūrat Yūsuf') WHERE id = 'wv-proj-island-yusuf';
UPDATE wv_graph_projections SET meta_json = json_set(coalesce(meta_json, '{}'), '$.group', 'Orientalism') WHERE id IN ('wv-proj-island-arjana', 'wv-proj-island-orientalism');
UPDATE wv_graph_projections SET meta_json = json_set(coalesce(meta_json, '{}'), '$.group', 'The modern state') WHERE id = 'wv-proj-island-hallaq';

INSERT OR IGNORE INTO wv_node_edges (id, from_node_id, to_node_id, relation_type, weight)
SELECT 'wve-rum-ev-' || lower(json_extract(e.data_json, '$.local_node_id')), e.id, c.id, 'supports', 1
  FROM wv_nodes e JOIN wv_nodes c ON c.id LIKE 'wv_node_qs30_2_6_%' AND c.node_type = 'claim'
       AND json_extract(c.data_json, '$.local_node_id') = json_extract(e.data_json, '$.claim_id')
 WHERE e.id LIKE 'wv_node_qs30_2_6_%' AND e.node_type = 'evidence';
INSERT OR IGNORE INTO wv_node_edges (id, from_node_id, to_node_id, relation_type, weight)
SELECT 'wve-rum-cl-' || lower(json_extract(c.data_json, '$.local_node_id')), c.id, n.id, 'about', 1
  FROM wv_nodes c JOIN wv_nodes n ON n.id LIKE 'wv_node_qs30_2_6_%' AND n.node_type = 'concept'
       AND json_extract(n.data_json, '$.local_node_id') = json_extract(c.data_json, '$.concept_id')
 WHERE c.id LIKE 'wv_node_qs30_2_6_%' AND c.node_type = 'claim';
INSERT OR IGNORE INTO wv_node_edges (id, from_node_id, to_node_id, relation_type, weight)
SELECT 'wve-rum-cn-' || lower(json_extract(n.data_json, '$.local_node_id')), n.id, g.id, 'part_of', 1
  FROM wv_nodes n JOIN wv_nodes g ON g.id LIKE 'wv_node_qs30_2_6_%' AND g.node_type = 'cluster'
       AND json_extract(g.data_json, '$.local_node_id') = json_extract(n.data_json, '$.cluster_id')
 WHERE n.id LIKE 'wv_node_qs30_2_6_%' AND n.node_type = 'concept';
DELETE FROM wv_node_layout WHERE graph_id = 'al-rum';

UPDATE wv_renderer_presets SET config_json = json_patch(config_json, '{"labels":{
  "tint.cluster":"violet","tint.era":"blue","tint.method":"violet","tint.lesson":"success","tint.theme":"gold",
  "tint.arjana-frame":"gold","tint.arjana-toolkit":"goldBright","tint.arjana-eras":"blue","tint.arjana-figures":"danger",
  "tint.arjana-forms":"dangerSoft","tint.arjana-bodies":"violet","tint.arjana-tropes":"warning",
  "kind.cluster":"Group","kind.era":"Era","kind.method":"Method","kind.monster_figure":"Figure","kind.motif":"Motif",
  "kind.trope":"Trope","kind.framework":"Framework","kind.lesson":"Lesson","kind.theme":"Theme","kind.cause":"Cause",
  "kind.insight":"Insight","kind.principle":"Principle",
  "tie.about.in":"A claim about it","tie.about.out":"About",
  "tie.illustrates.in":"An example","tie.illustrates.out":"An example of",
  "tie.related_to.in":"Related","tie.related_to.out":"Related",
  "tie.contradicts.in":"Against it","tie.contradicts.out":"Goes against",
  "tie.questions.in":"Questioned by","tie.questions.out":"Questions",
  "tie.appears_in.in":"Appears here","tie.appears_in.out":"Appears in",
  "tie.manifests_as.in":"A form of","tie.manifests_as.out":"Shows up as",
  "tie.embodies.in":"Shown by","tie.embodies.out":"Stands for",
  "tie.originates.in":"Started by","tie.originates.out":"Starts",
  "tie.derived_from.in":"Leads to","tie.derived_from.out":"Comes from",
  "tie.derives_from.in":"Leads to","tie.derives_from.out":"Comes from",
  "tie.fuses_with.in":"Joined with","tie.fuses_with.out":"Joined with",
  "tie.produces.in":"Made by","tie.produces.out":"Makes"}}')
 WHERE id = 'WVUI:graph';
