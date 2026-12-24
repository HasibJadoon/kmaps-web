-- 037: the whole Library, the talks, the Thinkers and the arcs filed by what each is about (owner 2026-12-25: "organize
-- properly by all these based on content", "some are multi domain"). meta_json.domains lists a work's or a person's domains,
-- the main one first (a work's is also its source_domain); meta_json.traditions the traditions a work stands in, where more
-- than one. Names and order of the domains: src/lib/domains.ts. Safe to run again.

-- works
UPDATE wv_sources SET source_domain = 'ethical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-17mWPOzqDrU','src-facchine-1mT1B_TA0iM','src-facchine-2mP8nX6awQc','src-facchine-5VXrC0SBNaY','src-facchine-6FVj_Um3oMQ','src-facchine-7ATlJIkE-YQ','src-facchine-7uYdAUzDKXs','src-facchine-8Xia1IPg_B0','src-facchine-AynyVUE_Wok','src-facchine-BIko3UYNTPI','src-facchine-C5Ohqr0G4V8','src-facchine-DK_l5r1xPFw','src-facchine-DeR3S88bPl8','src-facchine-HEEsiouAIa0','src-facchine-KDWCnKc2FG4','src-facchine-Lzn6EG2mNLI','src-facchine-MOt0ot-qSGQ','src-facchine-Nf-ekO31jjk','src-facchine-NqUOUTx7R-U','src-facchine-PHW-4kCGaEQ','src-facchine-SO9qnynCeQ8','src-facchine-Sk_GmfqQDhk','src-facchine-UoEXYko3rv8','src-facchine-ZNPZBKXUBzQ','src-facchine-clMpLgmFyCQ','src-facchine-djg3IzsixRI','src-facchine-eyVm9rAwj9M','src-facchine-h_ojBVupXnU','src-facchine-jj2sTxndQ9Q','src-facchine-kn44yh-BOdI','src-facchine-lCgy9XhZThs','src-facchine-lNW25DMRLbI','src-facchine-lNbr-isMCeI','src-facchine-m0iETQ9Zpjs','src-facchine-mvXA9MVl5X0','src-facchine-sqaQTd9GWoE','src-facchine-tcqc4z1LTJU','src-facchine-uXkeUuo5rXM','src-facchine-uffFOZow75Y','src-facchine-zHV81nyBZHM','src-facchine-zos896GQ5is','wv-src-al-akhlaq-wa-l-siyar','wv-src-al-da-wa-l-dawa','wv-src-al-dhull-wa-al-inkisar','wv-src-al-fawaid','wv-src-al-hikam-al-ataiyya','wv-src-al-riaya-li-huquq-allah','wv-src-al-tadhkira-fi-al-waz','wv-src-al-tibb-al-ruhani-ibn-al-jawzi','wv-src-ayyuha-al-walad','wv-src-bahr-al-dumu','wv-src-bustan-al-waizin','wv-src-hasan-basri-rasail-mawaiz','wv-src-hifz-al-umr','wv-src-ighathat-al-lahfan','wv-src-laftat-al-kabid','wv-src-madarij-al-salikin','wv-src-mukhtasar-minhaj-al-qasidin','wv-src-qut-al-qulub','wv-src-rasail-ibn-abi-al-dunya','wv-src-rawdat-al-muhibbin','wv-src-risalat-al-mustarshidin','wv-src-sayd-al-khatir','wv-src-tariq-al-hijratayn');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-1GIKCa1KUl4','src-facchine-5ESWkHtt4W0','src-facchine-74His-i0TZY','src-facchine-GW5GwDjHsTk','src-facchine-J8JjK6CqMbY','src-facchine-OU8q6JDAj3Q','src-facchine-P9ZcBnKdVMc','src-facchine-QLpgLejrIl0','src-facchine-i-2FogE0QaE','src-facchine-iDdP2eNtj6U','src-facchine-qRZltjTembA','src-facchine-s12JQd-Y6E4','src-facchine-yq-the-politics-of-representation-what-mamdanis-victory-means-f','src-gray-yt-3yUmqArCPiE','src-lbr-burke-reflections','src-lbr-cat-gray-liberalism','src-lbr-cat-gray-new-leviathans','src-lbr-cat-gray-post-liberalism','src-lbr-cat-mouffe-democratic-paradox','src-lbr-cat-mouffe-return-political','src-lbr-cat-schmitt-crisis-parliamentary','src-lbr-constant-liberty-ancients','src-lbr-harrington-oceana','src-lbr-hobhouse-liberalism','src-lbr-humboldt-sphere-duties','src-lbr-paine-rights-of-man','src-lbr-sidney-discourses','wv-src-tabai-al-istibdad');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-EdD0aDhz-FM','src-facchine-J_zT34O6ujU','src-facchine-LekH-2Uq350','src-facchine-WBltmeI_xns','src-facchine-WJe81XHziWo','src-facchine-d6Cx9myFKPk','src-facchine-eHdZsulNCBc','src-facchine-emn9tgLENTA','src-facchine-hWM4Dp4M7eM','src-facchine-iBF1iW6T-Lw','src-facchine-qwneAf6NPx4','src-facchine-uO2-DIWXpPc','src-facchine-v4gNzGqLrqE','src-facchine-yDXix5Jy8VQ','src-islam-christianity-voices','src-lbr-newman-apologia','wv-src-al-aqida-al-tahawiyya','wv-src-al-aqida-al-wasitiyya','wv-src-al-fiqh-al-akbar','wv-src-al-ibana','wv-src-al-tadmuriyya','wv-src-kitab-al-tawhid-ibn-abd-al-wahhab','wv-src-lumat-al-itiqad','wv-src-sanusi-aqaid-mutun','wv-src-umdat-ahl-al-tawfiq');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-agamben-homo-sacer','src-lbr-cat-berlin-two-concepts','src-lbr-cat-foucault-security-territory','src-lbr-cat-foucault-society-defended','src-lbr-cat-gray-two-faces','src-lbr-cat-nozick-anarchy-state-utopia','src-lbr-cat-oakeshott-rationalism-politics','src-lbr-cat-popper-open-society','src-lbr-cat-rawls-political-liberalism','src-lbr-cat-sandel-limits-justice','src-lbr-cat-schmitt-concept-political','src-lbr-kant-perpetual-peace','src-lbr-mill-on-liberty','src-lbr-note-carl-schmitt','src-lbr-rousseau-social-contract','wv-src-yt-ZkWd8FqEbuE');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-01ASPF_-XFI','src-facchine-CTFFWhguuME','src-facchine-Cqpb9o6LXO8','src-facchine-lzyQeXBaggg','src-facchine-wj8zvcEJRWg','src-facchine-yq-faith-and-politics-in-the-west-when-absence-is-the-right-mov','src-facchine-zRPZP6tfMT0','src-lbr-filmer-patriarcha','src-lbr-jewish-question','src-lbr-locke-letter-toleration','src-lbr-locke-two-treatises','src-sov-dante-monarchia','src-sov-gregory-vii-hermann','src-sov-guide-sv-3','src-sov-unam-sanctam','wv-src-umm-al-qura-kawakibi');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-9Fx155X0qiA','src-facchine-NPswM536wQo','src-facchine-WfI4KrV_28c','src-facchine-jjptEBY2N7A','src-facchine-zcGlHPPVA2Y','src-lbr-agreement-of-the-people','src-lbr-declaration-rights-of-man','src-lbr-federalist-papers','src-lbr-montesquieu-spirit-laws','src-lbr-us-declaration-independence','src-sov-abu-yala-ahkam-sultaniyya','src-sov-ibn-jamaa-tahrir-ahkam','src-sov-juwayni-ghiyath-al-umam','src-sov-mawardi-ahkam-sultaniyya');
UPDATE wv_sources SET source_domain = 'sociological', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-col-sen-poverty-famines','src-facchine-GqKcJemWaFA','src-facchine-HNwzrdpWdPQ','src-facchine-IOZ_oHIlTu0','src-facchine-LbRz13MG26g','src-facchine-NjtXBndKiOc','src-facchine-S66NE8clWRs','src-facchine-VmRue2kX-jg','src-facchine-aa0oeEM3HUc','src-facchine-gH6Kktx_LvY','src-facchine-gJV8rKvf_2Q','src-facchine-pU3VJ0_myNs','src-facchine-wXYLbPMMLhg','src-facchine-zwT5ht5TvaA');
UPDATE wv_sources SET source_domain = 'modernity', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine--cJItiPRAZY','src-facchine-BK97_F-KYvE','src-facchine-Fcs1ewsnvzE','src-facchine-GdjEViAOQLc','src-facchine-HqJuWOPl1cw','src-facchine-Pfj7MJJm2xQ','src-facchine-Sjsnmp-PqI0','src-facchine-YINCfwde7IE','src-facchine-bQin7EljyyU','src-facchine-crlTS93XnNs','src-facchine-h_zao6egE70','src-facchine-nlgKBkDAJBQ','src-facchine-xjWdoVvdNes');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-foucault-order-things','src-lbr-locke-essay-understanding','src-nietzsche-gay-science','src-rosenfeld-PXTviSFBVPo','wv-src-al-mabda-wa-l-maad','wv-src-discourse-method','wv-src-hayakil-al-nur','wv-src-isharat','wv-src-meditations','wv-src-shifa-nafs','wv-src-yt-ok42dabFCs0');
UPDATE wv_sources SET source_domain = 'legal', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-7c3wvSoEvdo','src-facchine-9xfyiNMuML8','src-facchine-yq-is-voting-haram-the-islamic-ruling-on-elections-essay','src-lbr-bill-of-rights-1689','src-lbr-cat-dworkin-taking-rights-seriously','src-lbr-habeas-corpus-1679','src-lbr-petition-of-right','src-lbr-shaybani-siyar-saghir','src-lbr-udhr-1948','src-sov-ibn-qayyim-turuq-hukmiyya');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-iqbal-armaghan-e-hijaz-fa','src-iqbal-armaghan-e-hijaz-ur','src-iqbal-asrar-e-khudi','src-iqbal-bal-e-jibril','src-iqbal-bang-e-dara','src-iqbal-payam-e-mashriq','src-iqbal-rumuz-e-bekhudi','src-iqbal-zabur-e-ajam','wv-src-al-imta-wa-l-muanasa','wv-src-shir-abi-al-ala');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-G4d-_wXfCAs','src-facchine-IWR9S6Ic8qY','src-facchine-J-iBHqWQ2Ik','src-facchine-ZASesV2FePU','src-facchine-_m36IrrSkpQ','src-facchine-wiYm_XbKUqk','src-facchine-yCYsWt4RxCk','src-lbr-cat-asad-on-suicide-bombing','src-lbr-cat-deneen-why-liberalism-failed','src-sov-guide-sv-5');
UPDATE wv_sources SET source_domain = 'sociological', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["sociological","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-MgzNAAXORhQ','src-facchine-dznQ7_b3e4E','src-facchine-raeJ438wXVY','src-facchine-rss-Buzzsprout13475903','src-facchine-rss-Buzzsprout18186207','src-facchine-u69mQ7I6Jo0','src-lbr-cat-friedman-capitalism-freedom','src-lbr-mill-subjection-women','src-lbr-smith-wealth-of-nations','src-lbr-wollstonecraft-vindication');
UPDATE wv_sources SET source_domain = 'modernity', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-2mBupFPaN_s','src-facchine-DrWXjs5Eq1w','src-facchine-EmKdh3DsQ40','src-facchine-IoynX4ea_6Y','src-facchine-M2icI1cfXII','src-facchine-MlNdPRMQ_Eg','src-facchine-_cAgGOcdL1c','src-facchine-klBzhqg82mQ','src-facchine-pTEQqEFqMrI');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-7sDr0gNeJts','src-facchine-XwyikkGGJZM','src-lbr-belloc-servile-state','src-lbr-carlyle-latter-day','src-lbr-cat-brown-undoing-demos','src-lbr-cat-hayek-road-serfdom','src-lbr-cat-macpherson-possessive-individualism','src-lbr-manifesto','src-lbr-tocqueville-democracy-america');
UPDATE wv_sources SET source_domain = 'modernity', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-1_UNi-4HbTI','src-facchine-Lsttbs8dfQE','src-facchine-MoZdQLtbZwg','src-facchine-W3Y7vODd47E','src-facchine-WGTHr1LwrgE','src-facchine-ZEIgLFuzdOo','src-facchine-tKOo87CNpB0','src-facchine-v_bul9k_Jko');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-arabic-arc','src-facchine-zQse9B7czVo','src-lbr-nietzsche-twilight','src-mindpalace-O_CpNxkSCXE','src-xenophanes-fragments','wv-src-rasail-ikhwan-al-safa','wv-src-tahafut-al-falasifa','wv-src-tahafut-al-tahafut');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-1YzawYxOSOA','src-facchine-CdIFj4ktxTE','src-facchine-SGQEerdmcZM','src-facchine-yq-are-all-religions-the-same-islam-and-the-false-promise-of-pe','src-lbr-cat-schuon-transcendent-unity','wv-src-al-irshad-juwayni','wv-src-faysal-al-tafriqa','wv-src-shifa-al-alil');
UPDATE wv_sources SET source_domain = 'art', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["art","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-film-300','src-orx-film-aladdin','src-orx-film-argo','src-orx-film-not-without-my-daughter','src-orx-film-the-sheik','src-orx-film-the-siege','src-orx-film-true-lies');
UPDATE wv_sources SET source_domain = 'legal', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-LCFdXUF6114','src-facchine-V4PiqNqg-HA','src-facchine-fjFhvBp3wNs','src-facchine-zBlvmGg4hPc','wv-src-al-risala-al-shafii','wv-src-al-umm','wv-src-ilam-al-muwaqqiin');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","religious","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-carlson-christian-law-clip','src-lbr-cat-abd-al-raziq-islam-usul','src-lbr-cat-schmitt-political-theology','src-lbr-pufendorf-religion-civil-society','src-lbr-rida-khilafa','src-sov-guide-sv-4','wv-src-yt-4xpNoKhUafk');
UPDATE wv_sources SET source_domain = 'scriptural', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-6_06kksJ7pM','wv-src-al-arbaun-al-nawawiyya','wv-src-arbaun-nawawi','wv-src-arbaun-qudsi','wv-src-mukhtasar-sahih-muslim','wv-src-sahih-al-bukhari','wv-src-sahih-muslim');
UPDATE wv_sources SET source_domain = 'scriptural', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-YabcMaAIehw','src-facchine-ca41MDDFFNs','wv-src-al-adab-al-mufrad','wv-src-ikhtiyar-al-awla','wv-src-jami-al-ulum-wa-al-hikam','wv-src-mukhtasar-jami-al-ulum-wa-al-hikam','wv-src-riyad-al-salihin');
UPDATE wv_sources SET source_domain = 'scriptural', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-al-muwatta','wv-src-bulugh-al-maram','wv-src-jami-al-tirmidhi','wv-src-sunan-abi-dawud','wv-src-sunan-al-nasai','wv-src-sunan-ibn-majah','wv-src-umdat-al-ahkam');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-col-blunt-secret-history-egypt','src-col-cobain-history-thieves','src-col-elkins-imperial-reckoning','src-col-mukerjee-churchills-secret-war','src-col-note-operation-legacy','src-facchine-8gChu5U2NGc');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-al-muallaqat','wv-src-diwan-al-shanfara','wv-src-diwan-labid-ibn-rabia','wv-src-diwan-tarafa-ibn-al-abd','wv-src-diwan-urwa-ibn-al-ward','wv-src-lamiyyat-al-arab');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","art"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-art-delacroix-sardanapalus','src-orx-art-gerome-slave-market','src-orx-art-gerome-snake-charmer','src-orx-art-ingres-odalisque','src-orx-art-nochlin-imaginary-orient','src-orx-film-reel-bad-arabs');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-arjana-muslims-western-imagination-2015','src-orientalism-arc','src-orx-cat-rodinson-mystique','src-orx-muir-life-mahomet-v2','src-orx-note-crone-cook','src-orx-note-watt');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-2VvvKbnXZa0','src-facchine-J3CiY3vU22k','src-facchine-N1crvvS36PM','src-facchine-ZFrqobdqz7A','src-facchine-sK4wzg3Vlxk','wv-src-al-islam-wal-nasraniyya');
UPDATE wv_sources SET source_domain = 'sociological', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["sociological","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-JMSbE6fvpGU','src-facchine-P-QGPORvx2A','src-facchine-muhC65Kqgr0','src-facchine-qNUAzzvhgCE','src-facchine-xXYYGreE7XI','src-lbr-ruskin-unto-this-last');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('src-rumi-masnavi','wv-src-diwan-abu-al-atahiya','wv-src-diwan-al-shafii','wv-src-diwan-zuhayr-ibn-abi-sulma','wv-src-tawq-al-hamama');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-renan-islamism-science','src-orx-andres-confusion','src-orx-note-gibb','src-orx-prideaux-imposture','src-orx-ross-pansebeia-islam');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-xvUiHRk_Tcc','src-facchine-xyMR4WykKo8','src-lbr-cat-foucault-what-is-enlightenment','src-lbr-cat-lyotard-postmodern-condition','src-lbr-kant-what-is-enlightenment');
UPDATE wv_sources SET source_domain = 'scriptural', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-bible','src-facchine-jagqNlQ-S5M','src-friedman-KpVv09iy66g','src-friedman-_A7pFcnHVoo','src-quran');
UPDATE wv_sources SET source_domain = 'sociological', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["sociological","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-A2djpXnGHTY','src-facchine-Eh6BTRDLLMA','src-facchine-JuKIdMewasg','src-facchine-_B56TcE7Ad8','src-facchine-uflOws5PZlY');
UPDATE wv_sources SET source_domain = 'ethical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-DLopUaCTt3Q','src-facchine-SlAVAGeFdlM','src-facchine-T_kEeVru2qI','src-facchine-WUhyZjKI3BU');
UPDATE wv_sources SET source_domain = 'linguistic', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["linguistic"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-Fq6q9MBCtfQ','src-facchine-IPkCvpnBEGs','src-facchine-UAZYluUcYmk','src-lane-lexicon-1863');
UPDATE wv_sources SET source_domain = 'modernity', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity","sociological","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-kingsnorth-against-the-machine','src-kingsnorth-o3klxw1mNV8','src-lbr-cat-asad-formations-secular','src-lbr-cat-asad-genealogies-religion');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-alcoran-1649','src-orx-note-alcoran-1649-reading-map','src-orx-note-goldziher','src-orx-note-wansbrough');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-derrida-specters-marx','src-lbr-cat-rorty-contingency-irony','src-lbr-note-michel-foucault','wv-src-ara-ahl-al-madina-al-fadila');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-9v0DVNDFxOs','src-facchine-nb2UrMohvDs','src-lbr-cat-mehta-liberalism-empire','src-lbr-mill-representative-government');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-al-furqan-bayna-awliya','wv-src-al-istiqama','wv-src-al-ubudiyya','wv-src-talbis-iblis');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-W_K08RvIw-g','src-friedman-xHavy__Lw0M','wv-src-al-sharia-al-ajurri','wv-src-al-shifa');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine--xwYTIx85iI','src-facchine-4A3mF785cA8','src-facchine-W56aHHjIjes');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","historical","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-col-dutt-economic-history-india','src-col-hunter-annals-rural-bengal','src-col-note-bengal-famine-1943');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-cromer-modern-egypt','src-orx-cromer-modern-egypt-v2','src-orx-hunter-indian-musalmans');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","political","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-col-balfour-declaration','src-col-mcmahon-hussein-correspondence','src-col-sykes-picot-agreement');
UPDATE wv_sources SET source_domain = 'ethical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-adab-al-dunya-wa-l-din','wv-src-lataif-al-maarif','wv-src-mukhtasar-lataif-al-maarif');
UPDATE wv_sources SET source_domain = 'ethical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-al-zuhd-ahmad','wv-src-al-zuhd-wa-al-raqaiq','wv-src-kutub-al-zuhd-al-musnada');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-p3vOHgeQKWc','src-lbr-halifax-charles-ii','src-lbr-macaulay-history-england');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-oQwx1vf_iK4','src-facchine-rqXavb26hDo','src-sov-weigall-akhnaton');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-al-burda','wv-src-al-madaih-al-nabawiyya','wv-src-nuniyyat-al-qahtani');
UPDATE wv_sources SET source_domain = 'modernity', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity","religious","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-attas-islam-secularism','src-lbr-cat-guenon-crisis-modern-world','src-lbr-cat-taylor-secular-age');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-nietzsche-beyond-good-evil','src-lbr-nietzsche-genealogy-morals','wv-src-al-tibb-al-ruhani');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","literary"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-nietzsche-zarathustra','wv-src-al-hawamil-wa-l-shawamil','wv-src-hayy-ibn-yaqzan');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('src-sov-ghazali-tibr-masbuk','src-sov-mawardi-tashil-nazar','src-sov-turtushi-siraj-muluk');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","legal","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-PsxNqc9tnKo','src-facchine-uFS16YISr7M','src-hallaq-impossible-state-2013');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","legal","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-nussbaum-liberty-conscience','src-lbr-ibn-taymiyya-siyasa','src-sovereignty-arc');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","modernity","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-KyeNKrS7itU','src-facchine-SvMlbG5JuGE','src-facchine-fLMvjFX23MQ');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","philosophical","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-afghani-radd-dahriyyin','src-lbr-cat-gray-seven-types-atheism','src-lbr-cat-iqbal-reconstruction');
UPDATE wv_sources SET source_domain = 'scriptural', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-al-fusul-fi-sirat-al-rasul','wv-src-al-shamail-al-muhammadiyya','wv-src-al-sira-al-nabawiyya-ibn-kathir');
UPDATE wv_sources SET source_domain = 'ethical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-bidayat-al-hidaya','wv-src-ihya-ulum-al-din');
UPDATE wv_sources SET source_domain = 'ethical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-61UWgCgkqpo','src-facchine-LNcjqPYbQYo');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-ctKGJMx8yv0','wv-src-muruj-al-dhahab');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine--QFr9LbQbfY','wv-src-ajaib-al-athar');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-Fc7zYmlHYes','src-orx-gibbon-50-52');
UPDATE wv_sources SET source_domain = 'legal', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-23jyDszh7MI','src-facchine-2GkYqyeJgkE');
UPDATE wv_sources SET source_domain = 'legal', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","political","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-2KuDH1mykUc','src-lbr-gulhane-1839');
UPDATE wv_sources SET source_domain = 'legal', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","political","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-habermas-facts-norms','src-lbr-grotius-war-peace');
UPDATE wv_sources SET source_domain = 'modernity', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-DnWB8dob_jE','src-facchine-GSxT5e3z3oU');
UPDATE wv_sources SET source_domain = 'modernity', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-Q6PSyeBWJwQ','src-facchine-QfHhFlNRZEc');
UPDATE wv_sources SET source_domain = 'modernity', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity","religious","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-cavanaugh-myth-religious-violence','wv-src-yt-Pjq2wnHePeM');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-note-said-orientalism','src-said-orientalism-1978');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-said-covering-islam','src-orx-note-lewis');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","religious","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-al-insan-al-kamil','wv-src-fusus-al-hikam');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-lSHBchDFYvs','src-gray-yt-5eALxGssOHY');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","philosophical","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-gray-yt-RFD02le56x4','src-lbr-cat-gray-enlightenments-wake');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","philosophical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-hobbes-leviathan','src-lbr-hume-essays');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","sociological","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-nussbaum-women-human-development','src-lbr-engels-socialism-utopian-scientific');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-mFRpmz6cUls','wv-src-iqtida-al-sirat');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","legal","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-ibn-taymiyya','wv-src-hujjat-allah-al-baligha');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","philosophical","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-philo-legum-allegoriae','wv-src-philo-opificio');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-luther-temporal','src-sov-calvin-civil-government');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine--zKk8XTWJNc','src-facchine-uctiyvm7SuQ');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-M1HsLaMxh8o');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","literary","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-said-culture-imperialism');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","orientalism","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-commons-egypt-1910');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-qx5V0W7YCfo');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","political","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-col-burke-hastings-speeches');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","sociological","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-col-famine-inquiry-1945');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","sociological","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-macaulay-minute-education');
UPDATE wv_sources SET source_domain = 'colonialism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","sociological","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-col-naoroji-poverty');
UPDATE wv_sources SET source_domain = 'ethical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-al-isharat-al-ilahiyya');
UPDATE wv_sources SET source_domain = 'ethical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-mizan-al-amal');
UPDATE wv_sources SET source_domain = 'ethical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","philosophical","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-LE1667vRESc');
UPDATE wv_sources SET source_domain = 'ethical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","philosophical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-ibn-arabi');
UPDATE wv_sources SET source_domain = 'ethical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","political","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-sov-ptah-hotep');
UPDATE wv_sources SET source_domain = 'ethical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","sociological","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-locke-thoughts-education');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-sifat-al-safwa');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-8L7ZLGtW_DY');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-ajaib-al-makhluqat');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","literary","linguistic"]')), updated_at = datetime('now')
 WHERE id IN ('src-litham-mulaththam');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","modernity","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-harari-homo-deus');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-GxSOyTp8KUg');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","political","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-moyn-last-utopia');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","political","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-tahtawi-takhlis');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","political","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-muqaddimat-ibn-khaldun');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","religious","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-lEv4U-MEPaM');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","scriptural","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-Y9-41Ktz7P0');
UPDATE wv_sources SET source_domain = 'historical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-4jti6Vuch00');
UPDATE wv_sources SET source_domain = 'legal', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","philosophical","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-pufendorf-whole-duty');
UPDATE wv_sources SET source_domain = 'legal', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","political","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-schmitt-nomos-earth');
UPDATE wv_sources SET source_domain = 'legal', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","political","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-sov-hammurabi');
UPDATE wv_sources SET source_domain = 'legal', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","religious","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-sov-aquinas-treatise-law');
UPDATE wv_sources SET source_domain = 'legal', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-jima-al-ilm');
UPDATE wv_sources SET source_domain = 'legal', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","sociological","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-kitab-al-kharaj');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","ethical","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-nahj-al-balagha');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-ashar-harb-al-basus');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","historical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-sov-budge-egyptian-literature');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-song-of-roland');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","orientalism","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-montesquieu-persian-letters');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","orientalism","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-dante-inferno-28');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","philosophical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-iqbal-javed-nama');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","political","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('src-iqbal-pas-cheh-bayad-kard');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","political","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-iqbal-zarb-e-kaleem');
UPDATE wv_sources SET source_domain = 'literary', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","religious","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-erasmus-praise-folly');
UPDATE wv_sources SET source_domain = 'modernity', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-7I-vOcBfAoY');
UPDATE wv_sources SET source_domain = 'modernity', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-AeN8DdFCQ90');
UPDATE wv_sources SET source_domain = 'modernity', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity","political","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-0mFxzCj9E08');
UPDATE wv_sources SET source_domain = 'modernity', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity","political","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-mahmood-religious-difference');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-jfkt3f3_zUA');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","art","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-art-delacroix-algiers');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","colonialism","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-art-description-egypte');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","colonialism","literary"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-bell-desert-sown');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","historical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-x-or-arnold');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","historical","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-note-rodinson');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","literary"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-kinglake-eothen');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","literary","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-burton-pilgrimage');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-x-or-zakariyya');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","modernity","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-hallaq-restating-orientalism');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","religious","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-snouck-mohammedanism');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","religious","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-note-massignon');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","religious","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-afghani-answer-renan');
UPDATE wv_sources SET source_domain = 'orientalism', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-orx-lane-manners-customs');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","ethical","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-bentham-principles');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","ethical","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-macintyre-after-virtue');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","ethical","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-macintyre-whose-justice');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","ethical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-al-munqidh-min-al-dalal');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","historical","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-condorcet-progress');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","historical","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-foucault-history-madness');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","linguistic","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-yt-3LqUA7W9wfg');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","literary","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-greek-arc');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","literary","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-bacon-new-atlantis');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","literary","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-ibn-tufayl-hayy-ockley');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","political","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-strauss-natural-right-history');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","religious","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-fasl-al-maqal');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-foucault-history-sexuality-1');
UPDATE wv_sources SET source_domain = 'philosophical', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","sociological","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-foucault-discipline-punish');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","colonialism","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-pitts-turn-to-empire');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","colonialism","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-afghani-urwa-wuthqa');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","ethical","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-sulwan-al-muta');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","historical","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-losurdo-counter-history');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","historical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-declaration-of-breda');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","legal","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-sov-guide-sv-2');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","literary"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-milton-areopagitica');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","modernity","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-aqwam-al-masalik');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","modernity","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-liberalism-arc');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-huntington-clash');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","orientalism","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-massad-islam-in-liberalism');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","philosophical","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-rawls-theory-justice');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","philosophical","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-fukuyama-end-history');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","philosophical","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-sov-cicero-republic');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","philosophical","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-foucault-birth-biopolitics');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","religious","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-sov-guide-sv-0');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","religious","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-gray-black-mass');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","religious","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-spinoza-theologico-political');
UPDATE wv_sources SET source_domain = 'political', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","religious","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('src-sov-guide-sv-1');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","ethical","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-Y5R2_0lQ-f4');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","ethical","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-9f5y6PiN1Lc');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-K6oHZtpaOBU');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","historical","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-al-milal-wal-nihal');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","historical","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-sov-josephus-against-apion');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","modernity","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-pius-ix-syllabus');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","modernity","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-milbank-theology-social-theory');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","philosophical","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-miftah-dar-al-saada');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","political","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-x-or-blunt');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","political","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('src-sov-augustine-city-of-god');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","scriptural","ethical","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-reading-library');
UPDATE wv_sources SET source_domain = 'religious', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","scriptural","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-x-or-rida');
UPDATE wv_sources SET source_domain = 'scriptural', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","historical","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-zad-al-maad');
UPDATE wv_sources SET source_domain = 'scriptural', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-K54GwoAQ9D0');
UPDATE wv_sources SET source_domain = 'scriptural', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","orientalism","historical"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-ipXMId7mBfk');
UPDATE wv_sources SET source_domain = 'scriptural', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","religious","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-al-adhkar');
UPDATE wv_sources SET source_domain = 'sociological', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["sociological","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-src-ighathat-al-umma');
UPDATE wv_sources SET source_domain = 'sociological', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["sociological","historical","political"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-polanyi-great-transformation');
UPDATE wv_sources SET source_domain = 'sociological', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["sociological","legal"]')), updated_at = datetime('now')
 WHERE id IN ('src-facchine-xtx-fOJJdH0');
UPDATE wv_sources SET source_domain = 'sociological', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["sociological","political","religious"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-chesterton-whats-wrong');
UPDATE wv_sources SET source_domain = 'sociological', meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["sociological","religious","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('src-lbr-cat-mahmood-politics-piety');

-- people
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-algernon-sidney','wv-person-anthony-ashley-cooper-shaftesbury','wv-person-benjamin-constant','wv-person-c-b-macpherson','wv-person-chantal-mouffe','wv-person-charles-ii','wv-person-francis-fukuyama','wv-person-george-savile-halifax','wv-person-james-harrington','wv-person-patrick-deneen','wv-person-robert-filmer','wv-person-samuel-huntington','wv-person-the-levellers','wv-person-thomas-jefferson','wv-person-thomas-paine','wv-person-tucker-carlson','wv-person-wendy-brown','wv-person-wilhelm-von-humboldt');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-aeschylus','wv-person-al-shanfara','wv-person-aristophanes','wv-person-euripides','wv-person-homer','wv-person-labid-ibn-rabia','wv-person-many-hands','wv-person-sophocles','wv-person-taha-husayn','wv-person-tarafa-ibn-al-abd','wv-person-urwa-ibn-al-ward','wv-person-zuhayr-ibn-abi-sulma');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-adam-rosenfeld','wv-person-al-kindi','wv-person-anaximander','wv-person-anaximenes','wv-person-descartes','wv-person-fedor-benovich','wv-person-gassendi','wv-person-ibn-sina','wv-person-jacques-derrida','wv-person-mind-palace','wv-person-sextus-empiricus','wv-person-thales');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-aga-khan-v','wv-person-al-ashari','wv-person-al-kinani','wv-person-al-malati','wv-person-al-sanusi','wv-person-fariza-gulomikova','wv-person-ibn-abd-al-wahhab','wv-person-john-henry-newman','wv-person-manis-friedman','wv-person-qasim-al-rassi','wv-person-rahmatullah-kayranawi','wv-person-timothy-i');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["art"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ben-affleck','wv-person-brian-gilbert','wv-person-edward-zwick','wv-person-george-melford','wv-person-james-cameron','wv-person-john-musker','wv-person-ron-clements','wv-person-walt-disney-pictures','wv-person-zack-snyder');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-dhahabi','wv-person-al-waqidi','wv-person-ibn-hisham','wv-person-ibn-ishaq','wv-person-ibn-sad','wv-person-ibn-sayyid-al-nas','wv-person-musa-ibn-uqba','wv-person-nur-al-din-al-halabi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-jean-jacques-rousseau','wv-person-john-gray','wv-person-john-rawls','wv-person-leo-strauss','wv-person-michael-oakeshott','wv-person-michael-sandel','wv-person-robert-nozick','wv-person-thomas-hobbes');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-bukhari','wv-person-al-mundhiri','wv-person-al-nasai','wv-person-al-tirmidhi','wv-person-ibn-hajar-al-asqalani','wv-person-ibn-majah','wv-person-muslim-ibn-al-hajjaj','wv-person-saqib-hussain');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abu-yala-al-farra','wv-person-al-shaybani','wv-person-hammurabi','wv-person-hugo-grotius','wv-person-ibn-jamaa','wv-person-ronald-dworkin','wv-person-samuel-pufendorf');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-arthur-jeffery','wv-person-george-sale','wv-person-ignaz-goldziher','wv-person-john-medows-rodwell','wv-person-john-wansbrough','wv-person-robert-of-ketton','wv-person-theodor-noldeke');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-farabi','wv-person-condorcet','wv-person-francis-bacon','wv-person-giorgio-agamben','wv-person-karl-popper','wv-person-plato','wv-person-richard-rorty');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abu-talib-al-makki','wv-person-al-harith-al-muhasibi','wv-person-ibn-ata-allah','wv-person-muhammad-parsa','wv-person-najm-al-din-ibn-qudama','wv-person-ptahhotep');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-baladhuri','wv-person-al-jabarti','wv-person-al-masudi','wv-person-arthur-weigall','wv-person-herodotus','wv-person-mark-r-cohen');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-carl-heinrich-becker','wv-person-emile-dermenghem','wv-person-hamilton-gibb','wv-person-montgomery-watt','wv-person-sophia-arjana','wv-person-thomas-walker-arnold');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abdulmecid-i','wv-person-carl-schmitt','wv-person-james-madison','wv-person-national-constituent-assembly','wv-person-parliament-of-england','wv-person-un-general-assembly');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-edward-sell','wv-person-humphrey-prideaux','wv-person-john-of-damascus','wv-person-juan-andres','wv-person-karl-pfander','wv-person-peter-the-venerable');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abd-al-latif-tibawi','wv-person-bernard-lewis','wv-person-edward-gibbon','wv-person-patricia-crone','wv-person-robert-hoyland');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-john-calvin','wv-person-martin-luther','wv-person-pope-boniface-viii','wv-person-pope-gregory-vii','wv-person-pope-pius-ix');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-ajurri','wv-person-al-baqillani','wv-person-daniel-bannoura','wv-person-javad-hashmi','wv-person-preston-sprinkle');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["art","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-eugene-delacroix','wv-person-ingres','wv-person-jack-shaheen','wv-person-jean-leon-gerome');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-arthur-balfour','wv-person-francois-georges-picot','wv-person-henry-mcmahon','wv-person-mark-sykes');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["linguistic"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-bi-lisan-arabi','wv-person-ibn-jinni','wv-person-sangeen-khan','wv-person-sheldon-pearl');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abu-al-atahiya','wv-person-al-busiri','wv-person-jami','wv-person-rumi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-jahiz','wv-person-al-qahtani','wv-person-al-sharif-al-radi','wv-person-hesiod');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abu-bakr-al-razi','wv-person-al-suhrawardi','wv-person-alasdair-macintyre','wv-person-epictetus');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-frithjof-schuon','wv-person-ikhwan-al-safa','wv-person-mulla-sadra','wv-person-plotinus');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-edmund-burke','wv-person-jennifer-pitts','wv-person-sharif-husayn','wv-person-uday-singh-mehta');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-mubarakpuri','wv-person-behnam-sadeghi','wv-person-ibn-kathir','wv-person-mohsen-goudarzi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abu-abdallah-zanjani','wv-person-angelika-neuwirth','wv-person-muhammad-mustafa-azami','wv-person-nicolai-sinai');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ian-cobain','wv-person-madhusree-mukerjee','wv-person-william-wilson-hunter');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["linguistic","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abu-ubayda','wv-person-al-farra','wv-person-al-zajjaj');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["linguistic","scriptural","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-rummani','wv-person-al-zamakhshari','wv-person-ibn-qutayba');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","political","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-aristotle','wv-person-immanuel-kant','wv-person-martha-nussbaum');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abd-al-ghani-al-maqdisi','wv-person-abu-dawud','wv-person-al-qadi-iyad');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["sociological","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-friedrich-hayek','wv-person-mary-wollstonecraft','wv-person-milton-friedman');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-famine-inquiry-commission','wv-person-john-woodhead');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-hasan-al-basri','wv-person-al-qushayri');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-qashani','wv-person-ibn-abi-al-dunya');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-diogenes-laertius','wv-person-xenophon');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","political","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-mawardi','wv-person-al-turtushi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abu-hanifa','wv-person-ibn-qudama');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","historical","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-hilaire-belloc','wv-person-muhammad-husayn-haykal');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abu-al-ala-al-maarri','wv-person-abu-hayyan-al-tawhidi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","political","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-dante-alighieri','wv-person-john-milton');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-adriaan-reland','wv-person-simon-ockley');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-david-samuel-margoliouth','wv-person-richard-francis-burton');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-alexander-ross','wv-person-duncan-black-macdonald');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ibn-tufayl','wv-person-lucretius');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","political","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-jeremy-bentham','wv-person-jurgen-habermas');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","political","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-baruch-spinoza','wv-person-david-hume');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","religious","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-rene-guenon','wv-person-syed-muhammad-naquib-al-attas');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","philosophical","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-domenico-losurdo','wv-person-isaiah-berlin');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","sociological","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-friedrich-engels','wv-person-karl-marx');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-tahawi','wv-person-ibn-abi-al-izz');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-sharif-al-murtada','wv-person-desiderius-erasmus');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-john-milbank','wv-person-sayyid-ahmad-khan');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-aga-khan-iv','wv-person-diane-moore');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ibn-al-mubarak','wv-person-ibn-rajab');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","linguistic"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-khattabi','wv-person-nouman-ali-khan');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["sociological","modernity","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-saba-mahmood','wv-person-talal-asad');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["sociological","philosophical","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-adam-smith','wv-person-amartya-sen');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["art","orientalism","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-linda-nochlin');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","orientalism","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-gertrude-bell');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","political","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-evelyn-baring-cromer');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["colonialism","political","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-dadabhai-naoroji');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","historical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ibn-al-jawzi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","legal","religious","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ibn-qayyim');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-jili');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["ethical","philosophical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ibn-arabi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-caroline-elkins');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","colonialism","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-romesh-chunder-dutt');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-qazwini');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","literary","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-thomas-carlyle');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-yuval-noah-harari');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","orientalism","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-e-a-wallis-budge');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","orientalism","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-stephen-shoemaker');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-thucydides');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","political","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-thomas-babington-macaulay');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","political","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-samuel-moyn');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","political","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ibn-khaldun');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-flavius-josephus');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-maqrizi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["historical","sociological","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-karl-polanyi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","political","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-wael-hallaq');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","religious","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ibn-hazm');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-malik-ibn-anas');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","scriptural","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-shafii');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","scriptural","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abu-bakr-ibn-al-arabi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["legal","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abu-yusuf');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["linguistic","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-zawzani');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["linguistic","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-edward-lane');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["linguistic","philosophical","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-noam-chomsky');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["linguistic","scriptural","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abd-al-qahir-al-jurjani');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","colonialism","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-wilfrid-scawen-blunt');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-paul-kingsnorth');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-alexander-william-kinglake');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","philosophical","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-iqbal');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","political","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ibn-zafar');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","religious","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-g-k-chesterton');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-mustafa-sadiq-rafii');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["literary","sociological","art"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-john-ruskin');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["modernity","political","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-rifaa-al-tahtawi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-snouck-hurgronje');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","colonialism","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-napoleon-scholars');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-louis-massignon');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","historical","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-william-muir');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","historical","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-maxime-rodinson');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-joseph-schacht');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","linguistic"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-silvestre-de-sacy');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","literary","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-edward-said');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","literary","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-reynold-nicholson');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","religious","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ernest-renan');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["orientalism","scriptural","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ludovico-marracci');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","ethical","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-miskawayh');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","ethical","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-friedrich-nietzsche');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","ethical","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-marcus-aurelius');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-peter-adamson');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ibn-rushd');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-jean-francois-lyotard');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","modernity","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-fuad-zakariyya');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","modernity","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-charles-taylor');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","political","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-michel-foucault');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","religious","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-xenophanes');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["philosophical","religious","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-philo-alexandria');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-alexis-de-tocqueville');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","legal","literary"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-montesquieu');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","legal","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ali-abd-al-raziq');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-khayr-al-din-al-tunisi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","orientalism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-kmaps-notes');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","orientalism","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-joseph-massad');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","philosophical","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-john-stuart-mill');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","philosophical","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-cicero');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","philosophical","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-john-locke');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-kawakibi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","religious","colonialism"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-jamal-al-din-afghani');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["political","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-l-t-hobhouse');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-omid-safi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","ethical","philosophical","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-ghazali');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abd-al-qahir-al-baghdadi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","legal","philosophical","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ibn-taymiyya');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","legal","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-juwayni');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","legal","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-shah-wali-allah');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","modernity","political"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-william-cavanaugh');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","modernity","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-muhammad-abduh');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","orientalism","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-abraham-geiger');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-qadi-abd-al-jabbar');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","philosophical","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-shahrastani');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","philosophical","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-thomas-aquinas');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","philosophical","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-fakhr-al-din-al-razi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","political","modernity"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-tom-facchine');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","political","philosophical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-augustine-of-hippo');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["religious","political","scriptural"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-rashid-rida');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","historical","legal"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-tabari');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","legal","ethical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-nawawi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","legal","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-ahmad-ibn-hanbal');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","linguistic","historical"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-suyuti');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","orientalism","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-gabriel-said-reynolds');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","religious"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-al-darimi');
UPDATE wv_people SET meta_json = json_set(ifnull(meta_json, '{}'), '$.domains', json('["scriptural","sociological"]')), updated_at = datetime('now')
 WHERE id IN ('wv-person-amina-wadud');

-- the tradition of works that had none
UPDATE wv_sources SET tradition_id = 'wv-tradition-islam' WHERE tradition_id IS NULL AND id IN ('src-facchine--QFr9LbQbfY','src-facchine--xwYTIx85iI','src-facchine--zKk8XTWJNc','src-facchine-17mWPOzqDrU','src-facchine-1GIKCa1KUl4','src-facchine-1mT1B_TA0iM','src-facchine-23jyDszh7MI','src-facchine-2GkYqyeJgkE','src-facchine-2mP8nX6awQc','src-facchine-4A3mF785cA8','src-facchine-4jti6Vuch00','src-facchine-5ESWkHtt4W0','src-facchine-5VXrC0SBNaY','src-facchine-6FVj_Um3oMQ','src-facchine-6_06kksJ7pM','src-facchine-74His-i0TZY','src-facchine-7ATlJIkE-YQ','src-facchine-7I-vOcBfAoY','src-facchine-7c3wvSoEvdo','src-facchine-7uYdAUzDKXs','src-facchine-8L7ZLGtW_DY','src-facchine-8Xia1IPg_B0','src-facchine-8gChu5U2NGc','src-facchine-9Fx155X0qiA','src-facchine-9v0DVNDFxOs','src-facchine-9xfyiNMuML8','src-facchine-A2djpXnGHTY','src-facchine-AynyVUE_Wok','src-facchine-C5Ohqr0G4V8','src-facchine-CTFFWhguuME','src-facchine-DK_l5r1xPFw','src-facchine-DLopUaCTt3Q','src-facchine-DeR3S88bPl8','src-facchine-Eh6BTRDLLMA','src-facchine-Fc7zYmlHYes','src-facchine-Fq6q9MBCtfQ','src-facchine-GW5GwDjHsTk','src-facchine-GqKcJemWaFA','src-facchine-GxSOyTp8KUg','src-facchine-HEEsiouAIa0','src-facchine-IOZ_oHIlTu0','src-facchine-IPkCvpnBEGs','src-facchine-J8JjK6CqMbY','src-facchine-JMSbE6fvpGU','src-facchine-J_zT34O6ujU','src-facchine-JuKIdMewasg','src-facchine-K6oHZtpaOBU','src-facchine-KDWCnKc2FG4','src-facchine-LCFdXUF6114','src-facchine-LekH-2Uq350','src-facchine-Lzn6EG2mNLI','src-facchine-M1HsLaMxh8o','src-facchine-MOt0ot-qSGQ','src-facchine-N1crvvS36PM','src-facchine-Nf-ekO31jjk','src-facchine-NjtXBndKiOc','src-facchine-NqUOUTx7R-U','src-facchine-OU8q6JDAj3Q','src-facchine-P-QGPORvx2A','src-facchine-P9ZcBnKdVMc','src-facchine-PHW-4kCGaEQ','src-facchine-QLpgLejrIl0','src-facchine-S66NE8clWRs','src-facchine-SGQEerdmcZM','src-facchine-SO9qnynCeQ8','src-facchine-Sk_GmfqQDhk','src-facchine-T_kEeVru2qI','src-facchine-UAZYluUcYmk','src-facchine-UoEXYko3rv8','src-facchine-V4PiqNqg-HA','src-facchine-VmRue2kX-jg','src-facchine-W56aHHjIjes','src-facchine-WBltmeI_xns','src-facchine-WJe81XHziWo','src-facchine-WUhyZjKI3BU','src-facchine-W_K08RvIw-g','src-facchine-WfI4KrV_28c','src-facchine-XwyikkGGJZM','src-facchine-Y9-41Ktz7P0','src-facchine-YabcMaAIehw','src-facchine-ZFrqobdqz7A','src-facchine-ZNPZBKXUBzQ','src-facchine-_B56TcE7Ad8','src-facchine-_m36IrrSkpQ','src-facchine-aa0oeEM3HUc','src-facchine-ca41MDDFFNs','src-facchine-clMpLgmFyCQ','src-facchine-ctKGJMx8yv0','src-facchine-d6Cx9myFKPk','src-facchine-djg3IzsixRI','src-facchine-eHdZsulNCBc','src-facchine-eyVm9rAwj9M','src-facchine-fjFhvBp3wNs','src-facchine-gH6Kktx_LvY','src-facchine-gJV8rKvf_2Q','src-facchine-hWM4Dp4M7eM','src-facchine-h_ojBVupXnU','src-facchine-i-2FogE0QaE','src-facchine-iBF1iW6T-Lw','src-facchine-ipXMId7mBfk','src-facchine-jagqNlQ-S5M','src-facchine-jfkt3f3_zUA','src-facchine-jj2sTxndQ9Q','src-facchine-kn44yh-BOdI','src-facchine-lCgy9XhZThs','src-facchine-lEv4U-MEPaM','src-facchine-lNW25DMRLbI','src-facchine-lNbr-isMCeI','src-facchine-m0iETQ9Zpjs','src-facchine-mFRpmz6cUls','src-facchine-mvXA9MVl5X0','src-facchine-nb2UrMohvDs','src-facchine-oQwx1vf_iK4','src-facchine-p3vOHgeQKWc','src-facchine-pU3VJ0_myNs','src-facchine-qNUAzzvhgCE','src-facchine-qRZltjTembA','src-facchine-qwneAf6NPx4','src-facchine-qx5V0W7YCfo','src-facchine-raeJ438wXVY','src-facchine-s12JQd-Y6E4','src-facchine-sK4wzg3Vlxk','src-facchine-sqaQTd9GWoE','src-facchine-tcqc4z1LTJU','src-facchine-u69mQ7I6Jo0','src-facchine-uO2-DIWXpPc','src-facchine-uXkeUuo5rXM','src-facchine-uctiyvm7SuQ','src-facchine-uffFOZow75Y','src-facchine-wj8zvcEJRWg','src-facchine-xXYYGreE7XI','src-facchine-xtx-fOJJdH0','src-facchine-yDXix5Jy8VQ','src-facchine-yq-faith-and-politics-in-the-west-when-absence-is-the-right-mov','src-facchine-yq-the-politics-of-representation-what-mamdanis-victory-means-f','src-facchine-zBlvmGg4hPc','src-facchine-zHV81nyBZHM','src-facchine-zRPZP6tfMT0','src-facchine-zcGlHPPVA2Y','src-facchine-zos896GQ5is','src-facchine-zwT5ht5TvaA','src-iqbal-armaghan-e-hijaz-fa','src-iqbal-armaghan-e-hijaz-ur','src-iqbal-asrar-e-khudi','src-iqbal-bal-e-jibril','src-iqbal-bang-e-dara','src-iqbal-javed-nama','src-iqbal-pas-cheh-bayad-kard','src-iqbal-payam-e-mashriq','src-iqbal-rumuz-e-bekhudi','src-iqbal-zabur-e-ajam','src-iqbal-zarb-e-kaleem','src-lbr-cat-abd-al-raziq-islam-usul','src-lbr-cat-afghani-answer-renan','src-lbr-cat-attas-islam-secularism','src-lbr-cat-iqbal-reconstruction','src-lbr-cat-tahtawi-takhlis','src-lbr-x-or-rida','src-quran','src-sov-guide-sv-4');
UPDATE wv_sources SET tradition_id = 'wv-tradition-christianity' WHERE tradition_id IS NULL AND id IN ('src-bible','src-carlson-christian-law-clip','src-kingsnorth-against-the-machine','src-lbr-cat-cavanaugh-myth-religious-violence','src-lbr-cat-milbank-theology-social-theory','src-lbr-erasmus-praise-folly','src-lbr-luther-temporal','src-sov-guide-sv-3');
UPDATE wv_sources SET tradition_id = 'wv-tradition-judaism' WHERE tradition_id IS NULL AND id IN ('src-friedman-KpVv09iy66g','src-friedman-_A7pFcnHVoo','src-friedman-xHavy__Lw0M','src-sov-guide-sv-1','src-sov-josephus-against-apion');
UPDATE wv_sources SET tradition_id = 'wv-tradition-liberalism' WHERE tradition_id IS NULL AND id IN ('src-lbr-cat-berlin-two-concepts','src-lbr-cat-dworkin-taking-rights-seriously','src-lbr-cat-friedman-capitalism-freedom','src-lbr-cat-fukuyama-end-history','src-lbr-cat-gray-liberalism','src-lbr-cat-hayek-road-serfdom','src-lbr-cat-nozick-anarchy-state-utopia','src-lbr-cat-nussbaum-liberty-conscience','src-lbr-cat-nussbaum-women-human-development','src-lbr-cat-popper-open-society','src-lbr-cat-rawls-political-liberalism','src-lbr-cat-rawls-theory-justice','src-lbr-humboldt-sphere-duties','src-lbr-mill-subjection-women');
UPDATE wv_sources SET tradition_id = 'wv-tradition-enlightenment' WHERE tradition_id IS NULL AND id IN ('src-lbr-condorcet-progress','src-lbr-hume-essays');
UPDATE wv_sources SET tradition_id = 'wv-tradition-utilitarianism' WHERE tradition_id IS NULL AND id IN ('src-lbr-bentham-principles');
UPDATE wv_sources SET tradition_id = 'wv-tradition-marxism' WHERE tradition_id IS NULL AND id IN ('src-lbr-cat-losurdo-counter-history','src-lbr-engels-socialism-utopian-scientific','src-lbr-jewish-question','src-lbr-manifesto');
UPDATE wv_sources SET tradition_id = 'wv-tradition-postmodernism' WHERE tradition_id IS NULL AND id IN ('src-lbr-cat-derrida-specters-marx','src-lbr-cat-foucault-birth-biopolitics','src-lbr-cat-foucault-discipline-punish','src-lbr-cat-lyotard-postmodern-condition','src-lbr-cat-rorty-contingency-irony','src-lbr-nietzsche-twilight','src-lbr-note-michel-foucault','src-nietzsche-gay-science');
UPDATE wv_sources SET tradition_id = 'wv-tradition-anthropology' WHERE tradition_id IS NULL AND id IN ('src-lbr-cat-asad-formations-secular','src-lbr-cat-asad-genealogies-religion','src-lbr-cat-asad-on-suicide-bombing','src-lbr-cat-mahmood-politics-piety','src-lbr-cat-mahmood-religious-difference');
UPDATE wv_sources SET tradition_id = 'wv-tradition-greek-philosophy' WHERE tradition_id IS NULL AND id IN ('src-sov-guide-sv-2');
UPDATE wv_sources SET tradition_id = 'wv-tradition-modernity' WHERE tradition_id IS NULL AND id IN ('src-sov-guide-sv-5');
UPDATE wv_sources SET tradition_id = 'wv-tradition-falsafa' WHERE tradition_id IS NULL AND id IN ('wv-src-yt-ok42dabFCs0');

-- works standing in more than one tradition
UPDATE wv_sources SET meta_json = json_set(ifnull(meta_json, '{}'), '$.traditions', json('["wv-tradition-liberalism","wv-tradition-islam"]')) WHERE id IN ('src-facchine--cJItiPRAZY','src-facchine-01ASPF_-XFI','src-facchine-0mFxzCj9E08','src-facchine-1YzawYxOSOA','src-facchine-1_UNi-4HbTI','src-facchine-2KuDH1mykUc','src-facchine-2VvvKbnXZa0','src-facchine-2mBupFPaN_s','src-facchine-61UWgCgkqpo','src-facchine-7sDr0gNeJts','src-facchine-9f5y6PiN1Lc','src-facchine-AeN8DdFCQ90','src-facchine-BIko3UYNTPI','src-facchine-BK97_F-KYvE','src-facchine-CdIFj4ktxTE','src-facchine-Cqpb9o6LXO8','src-facchine-DnWB8dob_jE','src-facchine-DrWXjs5Eq1w','src-facchine-EdD0aDhz-FM','src-facchine-EmKdh3DsQ40','src-facchine-Fcs1ewsnvzE','src-facchine-G4d-_wXfCAs','src-facchine-GSxT5e3z3oU','src-facchine-GdjEViAOQLc','src-facchine-HNwzrdpWdPQ','src-facchine-HqJuWOPl1cw','src-facchine-IWR9S6Ic8qY','src-facchine-IoynX4ea_6Y','src-facchine-J-iBHqWQ2Ik','src-facchine-J3CiY3vU22k','src-facchine-K54GwoAQ9D0','src-facchine-KyeNKrS7itU','src-facchine-LE1667vRESc','src-facchine-LNcjqPYbQYo','src-facchine-LbRz13MG26g','src-facchine-Lsttbs8dfQE','src-facchine-M2icI1cfXII','src-facchine-MgzNAAXORhQ','src-facchine-MlNdPRMQ_Eg','src-facchine-MoZdQLtbZwg','src-facchine-NPswM536wQo','src-facchine-Pfj7MJJm2xQ','src-facchine-PsxNqc9tnKo','src-facchine-Q6PSyeBWJwQ','src-facchine-QfHhFlNRZEc','src-facchine-Sjsnmp-PqI0','src-facchine-SlAVAGeFdlM','src-facchine-SvMlbG5JuGE','src-facchine-W3Y7vODd47E','src-facchine-WGTHr1LwrgE','src-facchine-Y5R2_0lQ-f4','src-facchine-YINCfwde7IE','src-facchine-ZASesV2FePU','src-facchine-ZEIgLFuzdOo','src-facchine-_cAgGOcdL1c','src-facchine-bQin7EljyyU','src-facchine-crlTS93XnNs','src-facchine-dznQ7_b3e4E','src-facchine-emn9tgLENTA','src-facchine-fLMvjFX23MQ','src-facchine-h_zao6egE70','src-facchine-iDdP2eNtj6U','src-facchine-jjptEBY2N7A','src-facchine-klBzhqg82mQ','src-facchine-lSHBchDFYvs','src-facchine-lzyQeXBaggg','src-facchine-muhC65Kqgr0','src-facchine-nlgKBkDAJBQ','src-facchine-pTEQqEFqMrI','src-facchine-rqXavb26hDo','src-facchine-rss-Buzzsprout13475903','src-facchine-rss-Buzzsprout18186207','src-facchine-tKOo87CNpB0','src-facchine-uFS16YISr7M','src-facchine-uflOws5PZlY','src-facchine-v4gNzGqLrqE','src-facchine-v_bul9k_Jko','src-facchine-wXYLbPMMLhg','src-facchine-wiYm_XbKUqk','src-facchine-xjWdoVvdNes','src-facchine-xvUiHRk_Tcc','src-facchine-xyMR4WykKo8','src-facchine-yCYsWt4RxCk','src-facchine-yq-are-all-religions-the-same-islam-and-the-false-promise-of-pe','src-facchine-yq-is-voting-haram-the-islamic-ruling-on-elections-essay','src-facchine-zQse9B7czVo');
UPDATE wv_sources SET meta_json = json_set(ifnull(meta_json, '{}'), '$.traditions', json('["wv-tradition-christianity","wv-tradition-judaism"]')) WHERE id IN ('src-bible');
UPDATE wv_sources SET meta_json = json_set(ifnull(meta_json, '{}'), '$.traditions', json('["wv-tradition-liberalism","wv-tradition-feminism"]')) WHERE id IN ('src-lbr-mill-subjection-women','src-lbr-wollstonecraft-vindication');
UPDATE wv_sources SET meta_json = json_set(ifnull(meta_json, '{}'), '$.traditions', json('["wv-tradition-liberalism","wv-tradition-capitalism"]')) WHERE id IN ('src-lbr-cat-friedman-capitalism-freedom','src-lbr-cat-hayek-road-serfdom','src-lbr-smith-wealth-of-nations');
UPDATE wv_sources SET meta_json = json_set(ifnull(meta_json, '{}'), '$.traditions', json('["wv-tradition-marxism","wv-tradition-socialism"]')) WHERE id IN ('src-lbr-engels-socialism-utopian-scientific','src-lbr-manifesto');
UPDATE wv_sources SET meta_json = json_set(ifnull(meta_json, '{}'), '$.traditions', json('["wv-tradition-sufism","wv-tradition-islam"]')) WHERE id IN ('src-rumi-masnavi','wv-src-al-burda','wv-src-al-furqan-bayna-awliya','wv-src-al-hikam-al-ataiyya','wv-src-al-insan-al-kamil','wv-src-al-isharat-al-ilahiyya','wv-src-al-istiqama','wv-src-al-munqidh-min-al-dalal','wv-src-al-riaya-li-huquq-allah','wv-src-ayyuha-al-walad','wv-src-bidayat-al-hidaya','wv-src-fusus-al-hikam','wv-src-ihya-ulum-al-din','wv-src-madarij-al-salikin','wv-src-qut-al-qulub','wv-src-risalat-al-mustarshidin','wv-src-tariq-al-hijratayn');
UPDATE wv_sources SET meta_json = json_set(ifnull(meta_json, '{}'), '$.traditions', json('["wv-tradition-falsafa","wv-tradition-islam"]')) WHERE id IN ('wv-src-al-hawamil-wa-l-shawamil','wv-src-al-imta-wa-l-muanasa','wv-src-al-mabda-wa-l-maad','wv-src-al-tibb-al-ruhani','wv-src-ara-ahl-al-madina-al-fadila','wv-src-fasl-al-maqal','wv-src-hayakil-al-nur','wv-src-hayy-ibn-yaqzan','wv-src-isharat','wv-src-rasail-ikhwan-al-safa','wv-src-shifa-nafs','wv-src-tahafut-al-tahafut');

-- kinds: our written guides are articles, not artworks; letters, bulls and laws documents; epics and verse poetry
UPDATE wv_sources SET source_type = 'article' WHERE id IN ('src-lbr-note-carl-schmitt','src-lbr-note-michel-foucault','src-sov-guide-sv-0','src-sov-guide-sv-1','src-sov-guide-sv-2','src-sov-guide-sv-3','src-sov-guide-sv-4','src-sov-guide-sv-5');
UPDATE wv_sources SET source_type = 'book' WHERE id IN ('src-orx-art-description-egypte');
UPDATE wv_sources SET source_type = 'document' WHERE id IN ('src-lbr-macaulay-minute-education','src-sov-gregory-vii-hermann','src-sov-hammurabi','src-sov-unam-sanctam');
UPDATE wv_sources SET source_type = 'diwan' WHERE id IN ('src-orx-dante-inferno-28','src-orx-song-of-roland','src-rumi-masnavi');

-- Ibn Sīnā's al-Mabdaʾ wa-l-Maʿād had no century (he died in 1037); the abridged Ṣaḥīḥ Muslim is al-Mundhirī's
UPDATE wv_sources SET meta_json = json_set(ifnull(meta_json, '{}'), '$.century', 11) WHERE id = 'wv-src-al-mabda-wa-l-maad';
UPDATE wv_sources SET person_ref = 'PN:al-mundhiri' WHERE id = 'wv-src-mukhtasar-sahih-muslim';

-- the Sovereignty arc had no card, so it stood alone on a "More" shelf
UPDATE wv_sources SET meta_json = json_set(meta_json, '$.card', json('{"shelf":{"key":"journeys","order":1,"title":"Journeys","note":"Routes through history — read in order, each phase a station"},"order":3,"span":"24th c. BC – today","tagline":"Who has the final say, from the god-king to the modern state","stats":{"phases":6,"works":26,"passages":3458}}'))
 WHERE id = 'src-sovereignty-arc' AND json_extract(meta_json, '$.card') IS NULL;
