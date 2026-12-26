-- The Worldview graphs (Maps) become rows: which graphs exist, and how node kinds and links are coloured.
-- Before this the five graphs were a list in the worker and the colours a switch in each app.
-- Safe to run twice.

-- 1. One row per graph. slug = the id the apps ask for; filter_json.node_prefix = its nodes.
INSERT OR REPLACE INTO wv_graph_projections (id, slug, title, projection_type, filter_json, meta_json) VALUES
 ('wv-proj-island-al-rum',      'al-rum',      'al-Rūm 30:2–6 — claim and counter-claim',        'island', '{"node_prefix":"wv_node_qs30_2_6_"}', '{"order":1}'),
 ('wv-proj-island-arjana',      'arjana',      'Muslims in the Western Imagination',             'island', '{"node_prefix":"node-arjana-"}',      '{"order":2}'),
 ('wv-proj-island-orientalism', 'orientalism', 'Orientalism §I — the character map',             'island', '{"node_prefix":"wvn-orient-s1-"}',    '{"order":3}'),
 ('wv-proj-island-yusuf',       'yusuf',       'Sūrat Yūsuf — distillation',                     'island', '{"node_prefix":"wv_node_q12_"}',      '{"order":4}'),
 ('wv-proj-island-hallaq',      'hallaq',      'The Impossible State — ch. 1, Premises',         'island', '{"node_prefix":"wvn-hallaq-ch1-"}',   '{"order":5}'),
 ('wv-proj-island-quran-text',  'quran-text',  'Shoemaker: was the Qurʾān''s text fixed about 700?', 'island', '{"node_prefix":"wvn-qth-"}',      '{"order":6,"debate":"wv-debate-shoemaker-creating-the-quran"}');

-- 2. Colours as words of the graph screen (GET /ui): "tint.<node kind or cluster>" names a colour of the design
--    system, "edge.<relation>" a colour and, after a space, "dash" for a broken line. A kind with no word is grey,
--    a relation with no word the screen's gold.
UPDATE wv_renderer_presets SET config_json = json_patch(config_json, '{"labels":{
  "summary":"{claims} nodes · {links} links",
  "kind.thesis":"The question","kind.claim":"Claim","kind.counter_claim":"Answer","kind.evidence":"Source",
  "kind.concept":"Idea","kind.person":"Person","kind.thinker":"Thinker",
  "tie.rebuts.in":"The answer: against it","tie.rebuts.out":"Answers this claim",
  "tie.qualifies.in":"The answer: yes, but","tie.qualifies.out":"Answers this claim",
  "tie.confirms.in":"The answer: he is right","tie.confirms.out":"Answers this claim",
  "tie.supports.in":"Source","tie.supports.out":"Used for",
  "tie.part_of.in":"One of its claims","tie.part_of.out":"Part of",
  "tie.leads_to.in":"Comes from","tie.leads_to.out":"Leads to",
  "tint.thesis":"gold","tint.causes":"warning","tint.modernity_critique":"danger","tint.retrieval":"success",
  "tint.evidence":"blue","tint.evidence_group":"blue","tint.response":"violet",
  "tint.claim":"gold","tint.counter_claim":"danger","tint.concept":"goldBright","tint.principle":"goldBright",
  "tint.person":"success","tint.thinker":"success","ring.thinker":"1",
  "tint.trope":"warning","tint.monster_figure":"warning","tint.motif":"warning","tint.cause":"warning",
  "tint.framework":"dangerSoft","tint.insight":"goldBright",
  "edge.rebuts":"danger dash","edge.refutes":"danger dash","edge.contradicts":"danger dash","edge.challenges":"danger dash",
  "edge.opposes":"danger dash","edge.qualifies":"warning dash","edge.questions":"violet dash",
  "edge.confirms":"success","edge.contrasts_with":"danger dash"
}}') WHERE id = 'WVUI:graph';
