-- the pattern pill for كتب Forms VIII and III (كَتَبَ had one; اكْتَتَبَ and كَاتَبَ had none)
INSERT OR IGNORE INTO ar_ling_root_lemma_wazn (id, lemma_id, wazn_id, gram_term_ref, base_verb, transitivity, basis, confidence, is_disputed,
  source_slug, source_ref, quote_ar, status, transitivity_ref) VALUES
 ('LWZ:ktb:iktataba:form_viii', '9432304317b35a28865dcab3ca', 'WZ:iftaala_yaftaili', 'GT:form_family:form_viii', 'كَتَبَ', 'transitive',
  'source_attested', '1.0', 0, 'jawhari_sihah', 'sihah: كتب', 'واكْتَتَبْتُ الكتابَ، أي كَتَبْتُه', 'live', 'GT:transitivity:transitive'),
 ('LWZ:ktb:kataba3:form_iii', '5cac1c2bc3a27471902f5bb788', 'WZ:faala_yufaili', 'GT:form_family:form_iii', 'كَتَبَ', 'transitive',
  'source_attested', '1.0', 0, 'zamakhshari_asas_balagha', 'asas: كتب', 'وكاتب عبده. وأدّى كتابته', 'live', 'GT:transitivity:transitive');
