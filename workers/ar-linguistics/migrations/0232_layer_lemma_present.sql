-- The lemma page drawn from the root layers too (owner, 2026-12-02: "AL layers, root layers"): which layer shows under
-- each verb form on a word's page, in what order, in what shape, under what title. NULL = not on the lemma page.
ALTER TABLE ar_ling_reg_sub_layer ADD COLUMN lemma_present_json TEXT;
UPDATE ar_ling_reg_sub_layer SET lemma_present_json = '{"order":10,"shape":"chart","title_en":"The verb family","title_ar":"الصرف"}' WHERE sub_code = '22-BAB';
UPDATE ar_ling_reg_sub_layer SET lemma_present_json = '{"order":20,"shape":"government","title_en":"With and without prepositions","title_ar":"التعدية وحروف الجر"}' WHERE sub_code = '20-GOV';
UPDATE ar_ling_reg_sub_layer SET lemma_present_json = '{"order":30,"shape":"range","title_en":"Its range of meaning","title_ar":"نطاق المعنى"}' WHERE sub_code = '14-SENSE';
UPDATE ar_ling_reg_sub_layer SET lemma_present_json = '{"order":40,"shape":"lane","title_en":"In Lane","title_ar":"لين","source":"lane_lexicon"}' WHERE sub_code = '010-SRC';
